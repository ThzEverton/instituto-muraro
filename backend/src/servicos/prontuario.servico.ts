import { repositorioAcessoClinicoServico } from '../repositorios/acesso-clinico-servico.repositorio.js'
import { repositorioServico } from '../repositorios/servico.repositorio.js'
import { travarAcessoClinicoServico } from '../repositorios/transacao.repositorio.js'
import { acessoPacientePorProfissional } from '../utilitarios/acesso-clinico.js'
import { repositorioAnexoClinico } from '../repositorios/anexo-clinico.repositorio.js'
import { travarProntuario } from '../repositorios/transacao.repositorio.js'
import { repositorioEntradaProntuario } from '../repositorios/entrada-prontuario.repositorio.js'
import { repositorioPaciente } from '../repositorios/paciente.repositorio.js'
import { repositorioProfissional } from '../repositorios/profissional.repositorio.js'
import { repositorioProntuario } from '../repositorios/prontuario.repositorio.js'
import { repositorioRegistroAuditoria } from '../repositorios/registro-auditoria.repositorio.js'
import { repositorioRespostaFormulario } from '../repositorios/resposta-formulario.repositorio.js'
import { repositorioUsuario } from '../repositorios/usuario.repositorio.js'
import { repositorioVinculoClinico } from '../repositorios/vinculo-clinico.repositorio.js'
import { emTransacao } from '../repositorios/transacao.repositorio.js'
import { resultado as retornarResultado, type EntradaOperacao } from '../tipos/operacao.js'
import { Prisma } from '@prisma/client'
import { acessoServicos, anexoClinico, vinculo, conta, associacao, entrada, edicao, consultaVinculos, consultaPacientesClinicos } from '../validacoes/prontuario.validacao.js'
import { criarHashSenha } from '../utilitarios/senhas.js'

class ErroClinico extends Error {
  constructor(public status: number, mensagem: string) { super(mensagem) }
}

function tratar(e: unknown) {
  if (e instanceof ErroClinico) return retornarResultado(e.status, { erro: e.message })
  throw e
}

async function auditoria(t: Prisma.TransactionClient, usuarioId: string, acao: string, entidade: string, entidadeId: string) {
  await repositorioRegistroAuditoria(t).criar({ data: { usuarioId, acao, entidade, entidadeId } })
}

async function travaPaciente(t: Prisma.TransactionClient, pacienteId: string) {
  await travarProntuario(t, pacienteId)
}

async function acesso(t: Prisma.TransactionClient, usuarioId: string, pacienteId: string) {
  const profissional = await repositorioProfissional(t).buscarPrimeiro({ where: {
    usuarioId, ativo: true, usuario: { ativo: true, perfil: 'FISIOTERAPEUTA' },
  }, select: { id: true, nome: true, crefito: true } })
  if(profissional)await travarAcessoClinicoServico(t,profissional.id)
  if (!profissional || !await repositorioPaciente(t).contar({where:{id:pacienteId,...acessoPacientePorProfissional(profissional.id)}})) throw new ErroClinico(403, 'Acesso clinico nao autorizado')
  return profissional
}

const camposEntrada = { dadosClinicos: true, registroOriginalId: true,
  id: true, autorId: true, autorNome: true, autorRegistro: true, tipo: true, texto: true,
  situacao: true, versao: true, criadaEm: true, finalizadaEm: true,
} as const

export async function listarContas() {
    const dados = await repositorioUsuario().listar({ where: { perfil: 'FISIOTERAPEUTA', ativo: true },
      select: { id: true, nome: true, email: true, profissional: { select: { id: true } } }, orderBy: { nome: 'asc' }, take: 500 })
    return { dados }
}

export async function criarConta(req: EntradaOperacao) {
    const v = conta.safeParse(req.corpo)
    if (!v.success) return retornarResultado(400, { erro: 'Informe profissional, e-mail e senha de pelo menos 12 caracteres' })
    try {
      const senhaHash = await criarHashSenha(v.data.senha)
      const dados = await emTransacao(async t => {
        const profissional = await repositorioProfissional(t).buscarUnico({ where: { id: v.data.profissionalId } })
        if (!profissional?.ativo || profissional.usuarioId) throw new ErroClinico(409, 'Profissional indisponivel ou ja possui conta')
        const usuario = await repositorioUsuario(t).criar({ data: { nome: profissional.nome, email: v.data.email.toLowerCase(), senhaHash, perfil: 'FISIOTERAPEUTA' }, select: { id: true, nome: true, email: true } })
        const alterado = await repositorioProfissional(t).atualizarVarios({ where: { id: profissional.id, usuarioId: null, ativo: true }, data: { usuarioId: usuario.id } })
        if (!alterado.count) throw new ErroClinico(409, 'Profissional ja possui conta')
        await auditoria(t, req.identidade!.id, 'CRIAR_CONTA_CLINICA', 'profissional', profissional.id)
        return usuario
      })
      return retornarResultado(201, { dados })
    } catch (e) { return tratar(e) }
}

export async function associarConta(req: EntradaOperacao) {
    const v = associacao.safeParse(req.corpo)
    if (!v.success) return retornarResultado(400, { erro: 'Dados invalidos' })
    try {
      const dados = await emTransacao(async t => {
        const u = await repositorioUsuario(t).buscarUnico({ where: { id: v.data.usuarioId } })
        if (!u?.ativo || u.perfil !== 'FISIOTERAPEUTA') throw new ErroClinico(400, 'Conta clinica invalida')
        const alterado = await repositorioProfissional(t).atualizarVarios({ where: { id: v.data.profissionalId, ativo: true, usuarioId: null }, data: { usuarioId: u.id } })
        if (!alterado.count) throw new ErroClinico(409, 'Profissional indisponivel ou ja possui conta')
        await auditoria(t, req.identidade!.id, 'ASSOCIAR_CONTA_CLINICA', 'profissional', v.data.profissionalId)
        return { profissionalId: v.data.profissionalId, usuarioId: u.id }
      })
      return retornarResultado(201, { dados })
    } catch(e) { return tratar(e) }
}

export async function listarVinculos(req: EntradaOperacao) {
    const v = consultaVinculos.safeParse(req.consulta)
    if (!v.success) return retornarResultado(400, { erro: 'Selecione o profissional' })
    const profissionalId=v.data.profissionalId
    const manuais=await repositorioVinculoClinico().listar({where:{profissionalId},select:{id:true,pacienteId:true,ativo:true,paciente:{select:{nomeCompleto:true}}}})
    const automaticos=await repositorioPaciente().listar({where:{AND:[acessoPacientePorProfissional(profissionalId),{vinculosClinicos:{none:{profissionalId}}}]},select:{id:true,nomeCompleto:true,agendamentos:{where:{profissionalId,situacao:{in:['AGENDADO','AGUARDANDO_CONFIRMACAO','CONFIRMADO','EM_ATENDIMENTO','CONCLUIDO']}},select:{id:true},take:1}}})
    const dados=[...manuais.map(v=>({...v,origem:'MANUAL'})),...automaticos.map(p=>({id:'agenda:'+p.id,pacienteId:p.id,ativo:true,origem:p.agendamentos.length?'AGENDA':'SERVICO',paciente:{nomeCompleto:p.nomeCompleto}}))]
    return {dados:dados.sort((a,b)=>a.paciente.nomeCompleto.localeCompare(b.paciente.nomeCompleto,'pt-BR'))}
}

export async function listarAcessosServicos(req:EntradaOperacao){
 const v=consultaVinculos.safeParse(req.consulta)
 if(!v.success)return retornarResultado(400,{erro:'Selecione o profissional'})
 const profissionalId=v.data.profissionalId
 const [servicos,autorizados]=await emTransacao([
   repositorioServico().listar({where:{ativo:true},select:{id:true,nome:true},orderBy:{nome:'asc'}}),
   repositorioAcessoClinicoServico().listar({where:{profissionalId},select:{servicoId:true}})
 ])
 const ids=new Set(autorizados.map(a=>a.servicoId))
 return {dados:servicos.map(s=>({...s,autorizado:ids.has(s.id)}))}
}

export async function salvarAcessosServicos(req:EntradaOperacao){
 const v=acessoServicos.safeParse(req.corpo)
 if(!v.success)return retornarResultado(400,{erro:'Seleção de serviços inválida'})
 try{
  const dados=await emTransacao(async t=>{
   const {profissionalId,todos,servicoIds}=v.data
   await travarAcessoClinicoServico(t,profissionalId)
   const f=await repositorioProfissional(t).buscarUnico({where:{id:profissionalId}})
   if(!f?.ativo)throw new ErroClinico(400,'Profissional indisponível')
   const ativos=await repositorioServico(t).listar({where:{ativo:true,...(!todos?{id:{in:servicoIds}}:{})},select:{id:true}})
   if(!todos&&ativos.length!==servicoIds.length)throw new ErroClinico(400,'Um ou mais serviços estão indisponíveis')
   const ids=ativos.map(s=>s.id)
   const repo=repositorioAcessoClinicoServico(t)
   const anteriores=await repo.listar({where:{profissionalId},select:{servicoId:true}})
   await repo.removerVarios({where:{profissionalId,servicoId:{notIn:ids}}})
   if(ids.length)await repo.criarVarios({data:ids.map(servicoId=>({profissionalId,servicoId})),skipDuplicates:true})
   const antes=new Set(anteriores.map(a=>a.servicoId)),depois=new Set(ids)
   for(const id of ids)if(!antes.has(id))await auditoria(t,req.identidade!.id,'CONCEDER_ACESSO_SERVICO','profissional_servico_clinico',profissionalId+':'+id)
   for(const id of antes)if(!depois.has(id))await auditoria(t,req.identidade!.id,'REVOGAR_ACESSO_SERVICO','profissional_servico_clinico',profissionalId+':'+id)
   return {quantidade:ids.length}
  })
  return {dados}
 }catch(e){return tratar(e)}
}

export async function salvarVinculo(req: EntradaOperacao) {
    const v = vinculo.safeParse(req.corpo)
    if (!v.success) return retornarResultado(400, { erro: 'Vinculo invalido' })
    try {
      const dados = await emTransacao(async t => {
        await travaPaciente(t, v.data.pacienteId)
        const [p, f] = await Promise.all([repositorioPaciente(t).buscarUnico({ where: { id: v.data.pacienteId } }), repositorioProfissional(t).buscarUnico({ where: { id: v.data.profissionalId } })])
        if (!p || !f || (v.data.ativo && (!p.ativo || !f.ativo))) throw new ErroClinico(400, 'Paciente ou profissional indisponivel')
        const item = await repositorioVinculoClinico(t).criarOuAtualizar({ where: { pacienteId_profissionalId: { pacienteId: p.id, profissionalId: f.id } },
          create: v.data, update: { ativo: v.data.ativo } })
        await auditoria(t, req.identidade!.id, v.data.ativo ? 'CONCEDER_ACESSO' : 'REVOGAR_ACESSO', 'vinculo_clinico', item.id)
        return item
      })
      return { dados }
    } catch(e) { return tratar(e) }
}

export async function listarPacientesClinicos(req: EntradaOperacao) {
    const v = consultaPacientesClinicos.safeParse(req.consulta)
    if (!v.success) return retornarResultado(400, { erro: 'Consulta invalida' })
    const profissional=req.identidade!.perfil==='FISIOTERAPEUTA'?await repositorioProfissional().buscarPrimeiro({where:{usuarioId:req.identidade!.id,ativo:true,usuario:{ativo:true,perfil:'FISIOTERAPEUTA'}},select:{id:true}}):null
    if(req.identidade!.perfil==='FISIOTERAPEUTA'&&!profissional)return {dados:[],total:0}
    const where: Prisma.PacienteWhereInput = {
      ...(profissional?acessoPacientePorProfissional(profissional.id):{}),
      ...(v.data.busca ? { nomeCompleto: { contains: v.data.busca, mode: 'insensitive' } } : {}),
    }
    const [total, dados] = await emTransacao([
      repositorioPaciente().contar({ where }),
      repositorioPaciente().listar({ where, select: { id: true, nomeCompleto: true, ativo: true }, orderBy: { nomeCompleto: 'asc' }, skip: (v.data.pagina - 1) * 50, take: 50 }),
    ])
    return { dados, total }
}

export async function consultarProntuario(req: EntradaOperacao, exportar = false) {
    const { id } = req.parametros as { id: string }
    try {
      const dados = await emTransacao(async t => {
        await travaPaciente(t, id)
        if (req.identidade!.perfil === 'FISIOTERAPEUTA') await acesso(t, req.identidade!.id, id)
        const paciente = await repositorioPaciente(t).buscarUnicoOuFalhar({ where: { id }, select: { id: true, nomeCompleto: true, ativo: true } })
        const entradas = await repositorioEntradaProntuario(t).listar({ where: { prontuario: { pacienteId: id },
          ...(exportar ? { situacao: 'FINALIZADO' as const } : req.identidade!.perfil === 'FISIOTERAPEUTA' ? { OR: [{ situacao: 'FINALIZADO' as const }, { autorId: req.identidade!.id }] } : {}) }, select: camposEntrada, orderBy: { criadaEm: 'desc' } })
        await auditoria(t, req.identidade!.id, (exportar ? 'EXPORTAR_PRONTUARIO_PDF' : 'CONSULTAR_PRONTUARIO'), 'paciente', id)
        const formularios = await repositorioRespostaFormulario(t).listar({ where: { link: { pacienteId: id } },
          select: { id: true, respostas: true, enviadaEm: true, link: { select: { agendamentoId: true, modelo: { select: { titulo: true, versao: true, perguntas: true } } } } }, orderBy: { enviadaEm: 'desc' } })
        return { paciente, entradas, formularios, usuarioId: req.identidade!.id }
      })
      return { dados }
    } catch(e) { return tratar(e) }
}

async function validarOriginal(t: Prisma.TransactionClient, pacienteId: string, tipo: string, registroOriginalId?: string | null) {
  if (!registroOriginalId) return
  if (tipo !== 'ADENDO') throw new ErroClinico(400, 'Somente adendos podem referenciar um registro original')
  const original = await repositorioEntradaProntuario(t).buscarPrimeiro({where:{id:registroOriginalId, prontuario:{pacienteId}, situacao:'FINALIZADO'}})
  if (!original) throw new ErroClinico(400, 'Registro original finalizado n?o encontrado nesta ficha')
}

export async function criarEntrada(req: EntradaOperacao) {
    const { id } = req.parametros as { id: string }
    const v = entrada.safeParse(req.corpo)
    if (!v.success) return retornarResultado(400, { erro: 'Registro clinico invalido' })
    try {
      const dados = await emTransacao(async t => {
        await travaPaciente(t, id)
        const f = await acesso(t, req.identidade!.id, id)
        if (!(await repositorioPaciente(t).buscarUnico({ where: { id } }))?.ativo) throw new ErroClinico(409, 'Paciente inativo')
        const prontuario = await repositorioProntuario(t).buscarPrimeiro({ where: { pacienteId: id }, orderBy: { criadoEm: 'asc' } }) ?? await repositorioProntuario(t).criar({ data: { pacienteId: id } })
        await validarOriginal(t,id,v.data.tipo,v.data.registroOriginalId)
        const item = await repositorioEntradaProntuario(t).criar({ data: { ...v.data, prontuarioId: prontuario.id, autorId: req.identidade!.id, autorNome: f.nome, autorRegistro: f.crefito }, select: camposEntrada })
        await auditoria(t, req.identidade!.id, 'CRIAR_RASCUNHO', 'entrada_prontuario', item.id)
        return item
      })
      return retornarResultado(201, { dados })
    } catch(e) { return tratar(e) }
}

export async function atualizarEntrada(req: EntradaOperacao) {
    const { id, entradaId } = req.parametros as { id: string; entradaId: string }
    const v = edicao.safeParse(req.corpo)
    if (!v.success) return retornarResultado(400, { erro: 'Registro clinico invalido' })
    try {
      const dados = await emTransacao(async t => {
        await travaPaciente(t, id)
        await acesso(t, req.identidade!.id, id)
        if (!(await repositorioPaciente(t).buscarUnico({ where: { id } }))?.ativo) throw new ErroClinico(409, 'Paciente inativo')
        const existente = await repositorioEntradaProntuario(t).buscarPrimeiro({ where: { id: entradaId, prontuario: { pacienteId: id }, autorId: req.identidade!.id } })
        if (!existente) throw new ErroClinico(404, 'Registro nao encontrado')
        if (existente.situacao === 'FINALIZADO') throw new ErroClinico(409, 'Registro finalizado e imutavel; utilize um adendo')
        const originalId = v.data.registroOriginalId === undefined ? existente.registroOriginalId : v.data.registroOriginalId
        await validarOriginal(t,id,v.data.tipo,originalId)
        if(v.data.finalizar&&v.data.tipo==='PLANO_TERAPEUTICO'){
          const campos=v.data.dadosClinicos??existente.dadosClinicos
          const d=campos&&typeof campos==='object'&&!Array.isArray(campos)?campos as Record<string,unknown>:{}
          if(typeof d.objetivos!=='string'||!d.objetivos.trim()||typeof d.frequencia!=='string'||!d.frequencia.trim()||typeof d.sessoesPrevistas!=='number'||d.sessoesPrevistas<1)throw new ErroClinico(400,'Informe objetivos, frequência e sessões previstas')
        }
        const alterado = await repositorioEntradaProntuario(t).atualizarVarios({ where: { id: entradaId, situacao: 'RASCUNHO', versao: v.data.versao },
          data: { tipo: v.data.tipo, texto: v.data.texto, registroOriginalId: originalId, ...(v.data.dadosClinicos!==undefined?{dadosClinicos:v.data.dadosClinicos}:{}), versao: { increment: 1 }, ...(v.data.finalizar ? { situacao: 'FINALIZADO', finalizadaEm: new Date() } : {}) } })
        if (!alterado.count) throw new ErroClinico(409, 'Versao desatualizada; recarregue o registro')
        await auditoria(t, req.identidade!.id, v.data.finalizar ? 'FINALIZAR_REGISTRO' : 'EDITAR_RASCUNHO', 'entrada_prontuario', entradaId)
        return repositorioEntradaProntuario(t).buscarUnicoOuFalhar({ where: { id: entradaId }, select: camposEntrada })
      })
      return { dados }
    } catch(e) { return tratar(e) }
}

const camposAnexo={id:true,nome:true,mime:true,tamanho:true,autorNome:true,criadoEm:true} as const
export async function listarAnexos(req:EntradaOperacao){
 const {id}=req.parametros as {id:string}
 try{
  return await emTransacao(async t=>{
   await travaPaciente(t,id)
   if(req.identidade!.perfil==='FISIOTERAPEUTA')await acesso(t,req.identidade!.id,id)
   const dados=await repositorioAnexoClinico(t).listar({where:{pacienteId:id},select:camposAnexo,orderBy:{criadoEm:'desc'}})
   await auditoria(t,req.identidade!.id,'LISTAR_ANEXOS_CLINICOS','paciente',id)
   return {dados}
  })
 }catch(e){return tratar(e)}
}
export async function criarAnexo(req:EntradaOperacao){
 const {id}=req.parametros as {id:string}
 const v=anexoClinico.safeParse(req.corpo)
 if(!v.success)return retornarResultado(400,{erro:'Arquivo inválido. Envie PDF, JPG ou PNG de até 5 MB.'})
 const {nome,mime,conteudo}=v.data
 const bytes=Buffer.from(conteudo,'base64')
 const valido=bytes.length>0&&bytes.length<=5242880&&bytes.toString('base64')===conteudo&&(
 mime==='application/pdf'?bytes.subarray(0,5).toString()==='%PDF-':
 mime==='image/jpeg'?bytes.subarray(0,3).equals(Buffer.from([255,216,255])):
 bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))
 if(!valido)return retornarResultado(400,{erro:'Conteúdo incompatível com o tipo de arquivo ou tamanho inválido'})
 try{
  const dados=await emTransacao(async t=>{
   await travaPaciente(t,id)
   const f=await acesso(t,req.identidade!.id,id)
   if(!(await repositorioPaciente(t).buscarUnico({where:{id}}))?.ativo)throw new ErroClinico(409,'Paciente inativo')
   const repo=repositorioAnexoClinico(t)
   if(await repo.contar({where:{pacienteId:id}})>=100)throw new ErroClinico(409,'Limite de 100 anexos por paciente; consulte o administrador')
   const item=await repo.criar({data:{pacienteId:id,autorId:req.identidade!.id,autorNome:f.nome,nome,mime,tamanho:bytes.length,conteudo:bytes},select:camposAnexo})
   await auditoria(t,req.identidade!.id,'CRIAR_ANEXO_CLINICO','anexo_clinico',item.id)
   return item
  })
  return retornarResultado(201,{dados})
 }catch(e){return tratar(e)}
}
export async function baixarAnexo(req:EntradaOperacao){
 const {id,anexoId}=req.parametros as {id:string;anexoId:string}
 try{
  return await emTransacao(async t=>{
   await travaPaciente(t,id)
   if(req.identidade!.perfil==='FISIOTERAPEUTA')await acesso(t,req.identidade!.id,id)
   const item=await repositorioAnexoClinico(t).buscarPrimeiro({where:{id:anexoId,pacienteId:id}})
   if(!item)throw new ErroClinico(404,'Anexo não encontrado')
   await auditoria(t,req.identidade!.id,'BAIXAR_ANEXO_CLINICO','anexo_clinico',item.id)
   return {dados:{nome:item.nome,mime:item.mime,conteudo:Buffer.from(item.conteudo).toString('base64')}}
  })
 }catch(e){return tratar(e)}
}
