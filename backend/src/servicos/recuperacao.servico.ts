import {createHash,randomBytes} from 'node:crypto'
import {recuperacoes} from '../repositorios/recuperacao.repositorio.js'
import {repositorioUsuario} from '../repositorios/usuario.repositorio.js'
import {repositorioSessaoUsuario} from '../repositorios/sessao-usuario.repositorio.js'
import {repositorioRegistroAuditoria} from '../repositorios/registro-auditoria.repositorio.js'
import {emTransacao} from '../repositorios/transacao.repositorio.js'
import {resultado,type EntradaOperacao} from '../tipos/operacao.js'
import {solicitar,redefinir} from '../validacoes/autenticacao.validacao.js'
import {criarHashSenha,verificarSenha} from '../utilitarios/senhas.js'

const resumo=(token:string)=>createHash('sha256').update(token).digest('hex')

async function enviar(email:string,chave:string,remetente:string,origem:string){
  const conta=await repositorioUsuario().buscarUnico({where:{email}})
  if(!conta?.ativo||email.endsWith('.example'))return
  const token=randomBytes(32).toString('hex')
  const hash=resumo(token)
  await recuperacoes().emitir(conta.id,hash,new Date(Date.now()+900000))
  let aceita=false
  try{
    const r=await fetch('https://api.resend.com/emails',{
      method:'POST',redirect:'error',signal:AbortSignal.timeout(10000),
      headers:{Authorization:'Bearer '+chave,'Content-Type':'application/json'},
      body:JSON.stringify({from:remetente,to:[email],subject:'Instituto Muraro — redefinição de senha',
        text:'Para escolher uma nova senha, abra este link em até 15 minutos:\n'+origem+'/recuperar-senha#'+token+'\n\nSe não fez essa solicitação, ignore esta mensagem.'})
    })
    aceita=r.ok
  }finally{
    if(!aceita)await recuperacoes().consumir(hash)
    await repositorioRegistroAuditoria().criar({data:{usuarioId:conta.id,entidade:'usuario',entidadeId:conta.id,acao:aceita?'SOLICITAR_SENHA':'FALHA_EMAIL_SENHA'}})
  }
}

export async function solicitarSenha(req:EntradaOperacao){
  const r=solicitar.safeParse(req.corpo)
  if(!r.success)return resultado(400,{erro:'Confira o e-mail.'})
  const {RESEND_API_KEY:chave,EMAIL_REMETENTE:remetente,ORIGEM_APLICACAO:origem}=process.env
  if(!chave||!remetente||!origem||!/^https:\/\/[a-z0-9.-]+$/i.test(origem))return resultado(503,{erro:'Recuperação por e-mail indisponível. Procure a administração.'})
  void enviar(r.data.email,chave,remetente,origem).catch(()=>console.error('Falha na recuperação por e-mail'))
  return {dados:{recebido:true}}
}

export async function redefinirSenha(req:EntradaOperacao){
  const r=redefinir.safeParse(req.corpo)
  const invalido=()=>resultado(400,{erro:'Link inválido ou expirado. Solicite outro link.'})
  if(!r.success)return invalido()
  const hash=resumo(r.data.token)
  const item=await recuperacoes().obter(hash)
  if(!item?.usuario.ativo||item.expiraEm<=new Date())return invalido()
  if(await verificarSenha(r.data.novaSenha,item.usuario.senhaHash))return resultado(400,{erro:'Escolha uma senha diferente da anterior.'})
  const senhaHash=await criarHashSenha(r.data.novaSenha)
  const usuarioId=item.usuarioId
  return emTransacao(async t=>{
    if(!(await recuperacoes(t).consumir(hash)).count)return invalido()
    await repositorioUsuario(t).atualizar({where:{id:usuarioId,ativo:true,senhaHash:item.usuario.senhaHash},data:{senhaHash}})
    await repositorioSessaoUsuario(t).atualizarVarios({where:{usuarioId,revogadaEm:null},data:{revogadaEm:new Date()}})
    await repositorioRegistroAuditoria(t).criar({data:{usuarioId,acao:'REDEFINIR_SENHA',entidade:'usuario',entidadeId:usuarioId}})
    return {dados:{alterada:true}}
  })
}
