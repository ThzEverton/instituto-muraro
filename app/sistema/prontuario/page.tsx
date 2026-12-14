'use client'
import {usePerfilSessao} from '@/lib/sessao-interface'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import {CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, ClipboardList, Download, FileText, Pencil, Plus, Save, Search, ShieldCheck, UsersRound} from 'lucide-react'
import {SectionHeader,Empty,Badge,Dialog} from '@/components/physio/ui'

type Anexo = {id:string;nome:string;mime:string;tamanho:number;autorNome:string;criadoEm:string}
type Paciente = { id: string; nomeCompleto: string; ativo: boolean }
type Profissional = { id: string; nome: string; usuarioId: string | null }
type Conta = { id: string; nome: string; email: string; profissional: { id: string } | null }
type AcessoServico={id:string;nome:string;autorizado:boolean}
type Vinculo = { origem?:'MANUAL'|'AGENDA'|'SERVICO'; id: string; pacienteId: string; ativo: boolean; paciente: { nomeCompleto: string } }
type DadosClinicos = { dor?:number; queixa?:string; historico?:string; limitacoes?:string; objetivos?:string; frequencia?:string; sessoesPrevistas?:number; sessaoNumero?:number; conduta?:string; resposta?:string; orientacoes?:string }
const rotulosClinicos: Record<keyof DadosClinicos,string> = {dor:'Dor (0–10)',queixa:'Queixa principal',historico:'Histórico clínico',limitacoes:'Limitações funcionais',objetivos:'Objetivos terapêuticos',frequencia:'Frequência prevista',sessoesPrevistas:'Sessões previstas',sessaoNumero:'Número da sessão',conduta:'Conduta realizada',resposta:'Resposta ao tratamento',orientacoes:'Orientações'}
const camposPorTipo:Record<string,(keyof DadosClinicos)[]>={ANAMNESE:['queixa','historico','limitacoes','dor'],AVALIACAO:['queixa','historico','limitacoes','dor'],PLANO_TERAPEUTICO:['objetivos','frequencia','sessoesPrevistas','orientacoes'],EVOLUCAO:['sessaoNumero','dor','conduta','resposta','orientacoes'],ADENDO:[]}
type Entrada = { dadosClinicos?: DadosClinicos|null; registroOriginalId?:string|null; id: string; autorId: string; autorNome: string | null; autorRegistro: string | null; tipo: string; texto: string; situacao: string; versao: number; criadaEm: string; finalizadaEm: string | null }
type RespostaFormulario = { id: string; enviadaEm: string; respostas: Record<string, string | number | boolean | null>; link: { agendamentoId: string; modelo: { titulo: string; versao: number; perguntas: { id: string; rotulo: string }[] } } }
type Prontuario = { paciente: Paciente; entradas: Entrada[]; usuarioId: string; formularios: RespostaFormulario[] }
const tipos = [['ANAMNESE','Anamnese'],['AVALIACAO','Avaliação clínica'],['EVOLUCAO','Evolução'],['PLANO_TERAPEUTICO','Plano terapêutico'],['ADENDO','Adendo / correção']]
const campo = 'm-input mt-1 w-full'
const botao = 'm-btn primary'
const secundario = 'm-btn secondary'
class ErroApi extends Error { constructor(public status: number, mensagem: string) { super(mensagem) } }
async function api<T>(rota: string, metodo = 'GET', corpo?: object): Promise<T> {
  const r = await fetch('/api/sistema/' + rota, { method: metodo, headers: { 'Content-Type': 'application/json' }, cache: 'no-store', ...(corpo ? { body: JSON.stringify(corpo) } : {}) })
  const json = await r.json()
  if (!r.ok) throw new ErroApi(r.status, json.erro || 'Falha na operação')
  return json
}
const mensagem = (e: unknown) => e instanceof Error ? e.message : 'Falha na operação'

export default function Clinica() {
  const pacienteInicial=useSearchParams().get('pacienteId')??''
  const perfil=usePerfilSessao()
  const [erro, setErro] = useState('')
  const [abaAdmin, setAbaAdmin] = useState<'fichas' | 'acessos'>('fichas')
  async function sair() {
    try { await api('autenticacao/sair', 'POST', {}); window.location.replace('/sistema') }
    catch (e) { setErro(mensagem(e)) }
  }
  return <div className="m-modulo space-y-5">
    <SectionHeader eyebrow="GESTÃO CLÍNICA" title={perfil === 'ADMINISTRADOR' ? 'Prontuários e acessos clínicos' : 'Prontuário clínico'} description="Registros e acessos clínicos conforme perfil."/>
      {erro && <p role="alert" className="mb-3 ux-erro">{erro}</p>}
      {!perfil && <p>Verificando sessão...</p>}
      {perfil === 'ADMINISTRADOR' && <><div className="m-inline-actions" role="tablist" aria-label="Área clínica"><button type="button" role="tab" aria-selected={abaAdmin === 'fichas'} className={abaAdmin === 'fichas' ? botao : secundario} onClick={() => setAbaAdmin('fichas')}>Fichas clínicas</button><button type="button" role="tab" aria-selected={abaAdmin === 'acessos'} className={abaAdmin === 'acessos' ? botao : secundario} onClick={() => setAbaAdmin('acessos')}>Gerenciar acessos</button></div>{abaAdmin === 'fichas' ? <Prontuarios key={pacienteInicial} pacienteInicial={pacienteInicial} somenteLeitura /> : <Gestao />}</>}
      {perfil === 'FISIOTERAPEUTA' && <Prontuarios key={pacienteInicial} pacienteInicial={pacienteInicial} />}
      {perfil === 'RECEPCAO' && <p>O conteúdo clínico não está disponível para a recepção.</p>}

  </div>
}

function Gestao() {
  const [profissionais, setProfissionais] = useState<Profissional[]>([])
  const [contas, setContas] = useState<Conta[]>([])
  const [pacientes, setPacientes] = useState<Paciente[]>([])
  const [vinculos, setVinculos] = useState<Vinculo[]>([])
  const [servicosAcesso,setServicosAcesso]=useState<AcessoServico[]>([])
  const [servicosSelecionados,setServicosSelecionados]=useState<string[]>([])
  const [carregandoAcessos,setCarregandoAcessos]=useState(false)
  const [avisoAcesso,setAvisoAcesso]=useState('')
  const [filtroVinculos,setFiltroVinculos]=useState('')
  const [mostrarPacientes,setMostrarPacientes]=useState(false)
  const [profissionalId, setProfissionalId] = useState('')
  const [pacienteId, setPacienteId] = useState('')
  const [usuarioId, setUsuarioId] = useState('')
  const [busca, setBusca] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [carregando, setCarregando] = useState(true)
  const [pagina, setPagina] = useState(1)
  const [totalPaginas, setTotalPaginas] = useState(1)
  async function carregar() {
    setCarregando(true); setErro('')
    const [p,c] = await Promise.all([api<{ dados: Profissional[] }>('profissionais?ativo=true&limite=100'),api<{ dados: Conta[] }>('clinica/contas')])
    setProfissionais(p.dados); setContas(c.dados); setCarregando(false)
  }
  async function buscarPacientes(numero = 1) {
    const r = await api<{ dados: Paciente[]; paginacao: { totalPaginas: number } }>('pacientes?' + new URLSearchParams({ ativo: 'true', busca, limite: '20', pagina: String(numero) }))
    setPacientes(r.dados); setPagina(numero); setTotalPaginas(Math.max(1,r.paginacao.totalPaginas)); setPacienteId('')
  }
  useEffect(() => { carregar().catch(e => {setErro(mensagem(e));setCarregando(false)}) }, [])
  useEffect(() => {
    setVinculos([]);setServicosAcesso([]);setServicosSelecionados([]);setAvisoAcesso('');setMostrarPacientes(false);setFiltroVinculos('');setCarregandoAcessos(false); setUsuarioId(''); setSenha(''); setEmail('')
    if (!profissionalId) return
    let atual = true
    setCarregandoAcessos(true)
    const q=new URLSearchParams({profissionalId})
    Promise.all([api<{dados:Vinculo[]}>('clinica/vinculos?'+q),api<{dados:AcessoServico[]}>('clinica/acessos-servicos?'+q)]).then(([v,s])=>{if(atual){setVinculos(v.dados);setServicosAcesso(s.dados);setServicosSelecionados(s.dados.filter(x=>x.autorizado).map(x=>x.id))}}).catch(e=>{if(atual)setErro(mensagem(e))}).finally(()=>{if(atual)setCarregandoAcessos(false)})
    return () => { atual = false }
  }, [profissionalId])
  async function executar(acao: () => Promise<unknown>) {
    setOcupado(true); setErro('')
    try { await acao(); await carregar(); if (profissionalId) {
      const q=new URLSearchParams({profissionalId})
      const [v,s]=await Promise.all([api<{dados:Vinculo[]}>('clinica/vinculos?'+q),api<{dados:AcessoServico[]}>('clinica/acessos-servicos?'+q)])
      setVinculos(v.dados);setServicosAcesso(s.dados);setServicosSelecionados(s.dados.filter(x=>x.autorizado).map(x=>x.id))
    } }
    catch(e) {setErro(mensagem(e))}
    finally {setOcupado(false); setSenha('')}
  }
  function confirmarServicos(todos:boolean){
    const quantidade=todos?servicosAcesso.length:servicosSelecionados.length
    if(!window.confirm(todos?'Confirmar acesso a todos os serviços ativos? Isso libera a ficha completa dos pacientes atendidos nesses serviços, inclusive por outros profissionais. Bloqueios individuais são mantidos.':'Salvar acesso clínico aos '+quantidade+' serviços selecionados? A ficha completa dos pacientes desses serviços ficará acessível; bloqueios individuais são mantidos.'))return
    setAvisoAcesso('')
    void executar(async()=>{const r=await api<{dados:{quantidade:number}}>('clinica/acessos-servicos','POST',{profissionalId,todos,servicoIds:todos?[]:servicosSelecionados});setAvisoAcesso(r.dados.quantidade+' serviço(s) autorizado(s).')})
  }
  const profissional = profissionais.find(p => p.id === profissionalId)
  return <section className="space-y-6 m-card">
    <div className="m-clinical-notice"><div><strong>Controle de acesso clínico</strong><p>1. Escolha um profissional. 2. Crie ou associe sua conta. 3. Confirme os serviços que ele pode consultar. Use permissões individuais apenas para exceções. Consultas administrativas ao prontuário são auditadas.</p></div></div>
    {erro && <div role="alert" className="text-sm ux-erro">{erro} <button type="button" className={secundario} onClick={() => carregar().catch(e => {setErro(mensagem(e));setCarregando(false)})}>Tentar novamente</button></div>}
    {carregando ? <p>Carregando profissionais...</p> : <><label className="block text-sm">Profissional<select aria-label="Profissional" className={campo} value={profissionalId} disabled={ocupado || profissionais.length === 0} onChange={e => setProfissionalId(e.target.value)}><option value="">Selecione</option>{profissionais.map(p => <option key={p.id} value={p.id}>{p.nome}</option>)}</select></label>
    {!profissional && (profissionais.length === 0 && !erro ? <div className="space-y-4"><Empty title="Nenhum fisioterapeuta cadastrado" description="Cadastre um profissional para configurar a conta e os vínculos clínicos."/><Link className={botao} href="/sistema/profissionais">Cadastrar fisioterapeuta</Link></div> : <Empty title="Selecione um fisioterapeuta" description="Escolha um profissional para administrar sua conta e os vínculos com pacientes."/>)}
    {profissional && <>
      <div className="space-y-3 rounded-xl border p-4">
        <h2 className="font-semibold">Conta de acesso</h2>
        {profissional.usuarioId ? <p className="text-sm">Conta associada: {contas.find(c => c.id === profissional.usuarioId)?.email ?? 'Conta cadastrada'}</p> : <>
          <form className="space-y-3" onSubmit={e => {e.preventDefault(); void executar(() => api('clinica/contas','POST',{ profissionalId,email,senha }))}}>
            <label className="block text-sm">E-mail<input type="email" required value={email} onChange={e => setEmail(e.target.value)} className={campo}/></label>
            <label className="block text-sm">Senha inicial (mínimo de 12 caracteres)<input type="password" autoComplete="new-password" minLength={12} maxLength={128} required value={senha} onChange={e => setSenha(e.target.value)} className={campo}/></label>
            <button className={botao} disabled={ocupado}>Criar conta de fisioterapeuta</button>
          </form>
          <form className="space-y-3 border-t pt-3" onSubmit={e => {e.preventDefault(); void executar(() => api('clinica/associacoes','POST',{ profissionalId,usuarioId }))}}>
            <label className="block text-sm">Ou associar conta existente<select className={campo} required value={usuarioId} onChange={e => setUsuarioId(e.target.value)}><option value="">Selecione</option>{contas.filter(c => !c.profissional).map(c => <option key={c.id} value={c.id}>{c.nome} — {c.email}</option>)}</select></label>
            <button className={secundario} disabled={ocupado || !usuarioId}>Associar</button>
          </form>
        </>}
      </div>
      <div className="space-y-4 rounded-xl border p-4">
        <div className="m-card-head"><div><h2>Autorizações por serviço</h2><p>Selecione os serviços clínicos que este profissional pode consultar, sem precisar liberar cada paciente.</p></div><Badge tone="blue">{servicosAcesso.filter(s=>s.autorizado).length} / {servicosAcesso.length} autorizados</Badge></div>
        {avisoAcesso&&<p role="status" className="ux-sucesso">{avisoAcesso}</p>}
        {carregandoAcessos?<p role="status">Carregando serviços...</p>:servicosAcesso.length===0?<Empty title="Nenhum serviço ativo" description="Cadastre serviços para autorizar o acesso por procedimento."/>:<>
          <div className="m-acessos-servicos">{servicosAcesso.map(s=><label key={s.id} className="m-acesso-servico"><input type="checkbox" checked={servicosSelecionados.includes(s.id)} disabled={ocupado} onChange={e=>setServicosSelecionados(ids=>e.target.checked?[...ids,s.id]:ids.filter(id=>id!==s.id))}/><span>{s.nome}</span>{s.autorizado&&<Badge tone="green">Autorizado</Badge>}</label>)}</div>
          <div className="m-inline-actions"><button type="button" className={botao} disabled={ocupado} onClick={()=>confirmarServicos(true)}><CheckCircle2 size={17}/> Confirmar todos os serviços</button><button type="button" className={secundario} disabled={ocupado} onClick={()=>confirmarServicos(false)}>Salvar seleção ({servicosSelecionados.length})</button></div>
          <p className="text-sm ux-secundario">A autorização vale para os serviços ativos atuais e seus pacientes, mesmo quando o atendimento está atribuído a outro profissional. Não modifica a agenda individual nem libera outros serviços. Novos serviços exigem confirmação.</p>
        </>}
      </div>
      <div className="space-y-3 rounded-xl border p-4">
        <div className="m-card-head"><div><h2>Permissões individuais</h2><p>{vinculos.filter(v=>v.ativo).length} pacientes autorizados · {vinculos.filter(v=>!v.ativo).length} bloqueados</p></div><button type="button" className={secundario} aria-expanded={mostrarPacientes} onClick={()=>setMostrarPacientes(x=>!x)}>{mostrarPacientes?'Ocultar pacientes':'Gerenciar exceções'} <ChevronDown size={16}/></button></div>
        {mostrarPacientes&&<><p className="text-sm ux-secundario">Atendimentos na própria agenda ou em serviços autorizados liberam a ficha. A revogação individual prevalece sobre ambos.</p>
        <form className="flex flex-wrap gap-2" onSubmit={e => {e.preventDefault(); buscarPacientes().catch(e => setErro(mensagem(e)))}}><input className="min-w-48 flex-1 rounded-lg border p-2" placeholder="Buscar paciente por nome" value={busca} onChange={e => setBusca(e.target.value)}/><button className={secundario}>Buscar</button></form>
        <div className="flex items-center gap-2 text-sm"><button className={secundario} disabled={pagina <= 1} onClick={() => buscarPacientes(pagina-1).catch(e => setErro(mensagem(e)))}>Anterior</button><span>{pagina}/{totalPaginas}</span><button className={secundario} disabled={pagina >= totalPaginas} onClick={() => buscarPacientes(pagina+1).catch(e => setErro(mensagem(e)))}>Próxima</button></div>
        <select aria-label="Paciente a autorizar" className={campo} value={pacienteId} onChange={e => setPacienteId(e.target.value)}><option value="">Selecione o paciente</option>{pacientes.map(p => <option key={p.id} value={p.id}>{p.nomeCompleto}</option>)}</select>
        <button className={botao} disabled={!pacienteId || ocupado} onClick={() => executar(() => api('clinica/vinculos','POST',{ pacienteId,profissionalId,ativo:true }))}>Autorizar acesso</button>
        <label className="m-field"><span className="m-field-label">Filtrar pacientes autorizados e bloqueados</span><input className={campo} value={filtroVinculos} onChange={e=>setFiltroVinculos(e.target.value)} placeholder="Nome do paciente"/></label><ul className="divide-y m-acessos-excecoes">{vinculos.filter(v=>v.paciente.nomeCompleto.toLocaleLowerCase('pt-BR').includes(filtroVinculos.toLocaleLowerCase('pt-BR'))).map(v => <li key={v.id} className="flex flex-wrap items-center justify-between gap-2 py-3"><span>{v.paciente.nomeCompleto} <small>({v.ativo ? (v.origem==='AGENDA'?'Autorizado pela agenda':v.origem==='SERVICO'?'Autorizado pelo serviço':'Autorizado manualmente') : 'Revogado'})</small></span><button className={secundario} disabled={ocupado} onClick={() => {if (window.confirm(v.ativo ? 'Revogar acesso a este paciente?' : 'Reativar acesso?')) void executar(() => api('clinica/vinculos','POST',{ pacienteId:v.pacienteId,profissionalId,ativo:!v.ativo }))}}>{v.ativo ? 'Revogar' : 'Reativar'}</button></li>)}</ul></>}
      </div>
    </>}</>}
  </section>
}

function Prontuarios({somenteLeitura = false, pacienteInicial = ''}: {somenteLeitura?: boolean; pacienteInicial?: string}) {
  const [pacientes,setPacientes] = useState<Paciente[]>([])
  const [busca,setBusca] = useState('')
  const [pagina,setPagina] = useState(1)
  const [total,setTotal] = useState(0)
  const [id,setId] = useState('')
  const [prontuario,setProntuario] = useState<Prontuario | null>(null)
  const [erro,setErro] = useState('')
  const [erroEditor,setErroEditor] = useState('')
  const [aviso,setAviso] = useState('')
  const [ocupado,setOcupado] = useState(false)
  const [carregando,setCarregando] = useState(true)
  const [tipo,setTipo] = useState('EVOLUCAO')
  const [texto,setTexto] = useState('')
  const [dadosClinicos,setDadosClinicos] = useState<DadosClinicos>({})
  const [edicao,setEdicao] = useState<Entrada | null>(null)
  const [editor,setEditor] = useState(false)
  const [exportando,setExportando] = useState(false)
  const [referencia,setReferencia] = useState<Entrada | null>(null)
  const [visao,setVisao] = useState<'historico'|'formularios'|'anexos'>('historico')
  const [anexos,setAnexos]=useState<Anexo[]>([])
  const [arquivo,setArquivo]=useState<File|null>(null)
  const [anexando,setAnexando]=useState(false)
  const [erroAnexo,setErroAnexo]=useState('')
  const [carregandoAnexos,setCarregandoAnexos]=useState(false)
  const [filtro,setFiltro] = useState('TODOS')
  const rota = 'clinica/pacientes/' + encodeURIComponent(id) + '/prontuario'
  const iniciais = (nome: string) => nome.trim().split(/\s+/).slice(0,2).map(n=>n[0]).join('').toUpperCase()
  const data = (valor: string) => new Date(valor).toLocaleString('pt-BR', {dateStyle:'short',timeStyle:'short'})

  async function buscar(numero=1, termo=busca) {
    setCarregando(true)
    try {
      const r = await api<{ dados: Paciente[]; total: number }>('clinica/pacientes?' + new URLSearchParams({ busca:termo, pagina:String(numero) }))
      setPacientes(r.dados); setPagina(numero); setTotal(r.total)
    } finally {setCarregando(false)}
  }
  useEffect(() => {
    if(!pacienteInicial){void buscar(1,'').catch(e=>setErro(mensagem(e)));return}
    void abrir(pacienteInicial,true)
  },[pacienteInicial])
  function limparEditor() {setDadosClinicos({});setReferencia(null);setEditor(false);setEdicao(null);setTexto('');setTipo('EVOLUCAO');setErroEditor('')}
  function abrirEditor(item?: Entrada) {
    setReferencia(null)
    setDadosClinicos(item?.dadosClinicos??{})
    setEdicao(item??null);setTipo(item?.tipo??'EVOLUCAO');setTexto(item?.texto??'');setErroEditor('');setAviso('');setEditor(true)
  }
  function corrigirRegistro(item: Entrada) {
    setDadosClinicos({});setReferencia(item);setEdicao(null);setTipo('ADENDO');setTexto('');setErroEditor('');setAviso('');setEditor(true)
  }
  function fecharEditor() {
    if (ocupado) return
    if (JSON.stringify(dadosClinicos)!==JSON.stringify(edicao?.dadosClinicos??{}) || texto !== (edicao?.texto??'') || tipo !== (edicao?.tipo??(referencia?'ADENDO':'EVOLUCAO'))) {
      if (!window.confirm('Descartar as alterações não salvas?')) return
    }
    limparEditor()
  }
  function bloquearFicha() {
    setProntuario(null);setId('');setAnexos([]);setArquivo(null);limparEditor();setAviso('')
    setErro('Seu acesso a esta ficha não está mais disponível. Consulte o administrador.')
  }
  async function abrir(pacienteId: string, vindoDaAgenda = false) {
    setOcupado(true);setProntuario(null);setAnexos([]);setArquivo(null);setErroAnexo('');limparEditor();setErro('');setAviso('');setId(pacienteId);setVisao('historico');setFiltro('TODOS')
    try {
      const ficha=(await api<{dados:Prontuario}>('clinica/pacientes/' + encodeURIComponent(pacienteId) + '/prontuario')).dados
      setProntuario(ficha)
      if(vindoDaAgenda){
        const nome=ficha.paciente.nomeCompleto
        setBusca(nome)
        await buscar(1,nome).catch(()=>setCarregando(false))
      }
    }
    catch(e) {
      setErro(e instanceof ErroApi && e.status===403?'Você não possui autorização para consultar o prontuário deste paciente. Solicite o vínculo ao administrador.':mensagem(e))
      setId('')
      if(vindoDaAgenda)await buscar(1,'').catch(()=>setCarregando(false))
    }
    finally {setOcupado(false)}
  }
  async function salvar(finalizar: boolean) {
    if (!id || !prontuario || ocupado) return
    const campos=Object.fromEntries(Object.entries(dadosClinicos).filter(([k,v])=>camposPorTipo[tipo]?.includes(k as keyof DadosClinicos)&&v!==undefined&&v!==''))
    if(!texto.trim()&&!Object.keys(campos).length){setErroEditor('Preencha os dados clínicos ou o registro.');return}
    if(Object.values(campos).some(v=>typeof v==='number'&&(!Number.isInteger(v)||v<0))){setErroEditor('Revise os valores numéricos.');return}
    if(finalizar&&tipo==='PLANO_TERAPEUTICO'&&(!dadosClinicos.objetivos?.trim()||!dadosClinicos.frequencia?.trim()||!dadosClinicos.sessoesPrevistas)){setErroEditor('Informe objetivos, frequência e sessões previstas.');return}
    if (finalizar && !window.confirm('Finalizar este registro? Depois não poderá ser alterado.')) return
    const textoRegistro = referencia
      ? 'Adendo ao registro ' + (tipos.find(t=>t[0]===referencia.tipo)?.[1]??referencia.tipo) + ' de ' + data(referencia.finalizadaEm??referencia.criadaEm) + ' — ' + (referencia.autorNome??'Autor cadastrado') + ' (ID: ' + referencia.id + ').\n\n' + texto.trim()
      : texto.trim()||'Registro clínico estruturado.'
    if(textoRegistro.length>30000){setErroEditor('O registro excede o limite de 30.000 caracteres.');return}
    setOcupado(true);setErroEditor('');setErro('')
    try {
      const payload={tipo,texto:textoRegistro,dadosClinicos:campos,registroOriginalId:referencia?.id??edicao?.registroOriginalId??null}
      let registro = edicao
      if (!registro) {
        registro = (await api<{dados:Entrada}>(rota,'POST',payload)).dados
        setEdicao(registro)
      }
      if (edicao || finalizar) {
        registro = (await api<{dados:Entrada}>(rota + '/' + registro.id,'PATCH',{...payload,versao:registro.versao,finalizar})).dados
      }
      // Preserve the server-confirmed result even if refreshing the history fails.
      const salvo = registro
      setProntuario(anterior=>anterior?{...anterior,entradas:[salvo,...anterior.entradas.filter(e=>e.id!==salvo.id)].sort((a,b)=>b.criadaEm.localeCompare(a.criadaEm))}:null)
      limparEditor();setVisao('historico');setFiltro('TODOS')
      setAviso(finalizar?'Registro finalizado. O histórico original está protegido.':'Rascunho salvo com sucesso.')
      try {setProntuario((await api<{dados:Prontuario}>(rota)).dados)}
      catch(e) {if(e instanceof ErroApi && [401,403,404].includes(e.status)) bloquearFicha();else setErro('Registro salvo, mas não foi possível atualizar o histórico.')}
    } catch(e) {
      if(e instanceof ErroApi && [401,403].includes(e.status)) {bloquearFicha();void buscar().catch(()=>{})}
      else setErroEditor(mensagem(e))
    } finally {setOcupado(false)}
  }

  useEffect(()=>{
    if(visao!=='anexos'||!id||!prontuario)return
    let ativo=true
    setCarregandoAnexos(true);setErroAnexo('');setAnexos([])
    api<{dados:Anexo[]}>('clinica/pacientes/'+encodeURIComponent(id)+'/anexos').then(r=>{if(ativo)setAnexos(r.dados)}).catch(e=>{if(ativo){if(e instanceof ErroApi&&[401,403].includes(e.status))bloquearFicha();else setErroAnexo(mensagem(e))}}).finally(()=>{if(ativo)setCarregandoAnexos(false)})
    return()=>{ativo=false}
  },[visao,id,prontuario?.paciente.id])
  async function enviarAnexo(){
    if(!arquivo||!id||anexando||ocupado)return
    if(arquivo.size>5242880||!['application/pdf','image/jpeg','image/png'].includes(arquivo.type)){setErroAnexo('Selecione PDF, JPG ou PNG de até 5 MB.');return}
    if(!window.confirm('Adicionar este arquivo ao histórico confidencial do paciente?'))return
    setAnexando(true);setOcupado(true);setErroAnexo('')
    try{
      const bytes=new Uint8Array(await arquivo.arrayBuffer())
      let binario=''
      for(let i=0;i<bytes.length;i+=8192)binario+=String.fromCharCode(...bytes.subarray(i,i+8192))
      const r=await api<{dados:Anexo}>('clinica/pacientes/'+encodeURIComponent(id)+'/anexos','POST',{nome:arquivo.name,mime:arquivo.type,conteudo:btoa(binario)})
      setAnexos(a=>[r.dados,...a]);setArquivo(null);setAviso('Anexo salvo no prontuário.')
    }catch(e){if(e instanceof ErroApi&&[401,403].includes(e.status))bloquearFicha();else setErroAnexo(mensagem(e))}
    finally{setAnexando(false);setOcupado(false)}
  }
  async function baixarAnexo(anexo:Anexo){
    if(ocupado)return
    setOcupado(true);setErroAnexo('')
    try{
      const r=await api<{dados:{nome:string;mime:string;conteudo:string}}>('clinica/pacientes/'+encodeURIComponent(id)+'/anexos/'+encodeURIComponent(anexo.id))
      const bytes=Uint8Array.from(atob(r.dados.conteudo),c=>c.charCodeAt(0))
      const url=URL.createObjectURL(new Blob([bytes],{type:'application/octet-stream'}))
      const a=document.createElement('a');a.href=url;a.download=r.dados.nome;a.click();window.setTimeout(()=>URL.revokeObjectURL(url),30000)
    }catch(e){if(e instanceof ErroApi&&[401,403].includes(e.status))bloquearFicha();else setErroAnexo(mensagem(e))}
    finally{setOcupado(false)}
  }

  async function exportarPdf() {
    if(!prontuario||exportando)return
    setExportando(true);setErro('')
    try{
      const r=await fetch('/api/sistema/'+rota+'/pdf',{cache:'no-store'})
      if(!r.ok){const j=await r.json();throw new ErroApi(r.status,j.erro??'Não foi possível gerar o PDF.')}
      if(!r.headers.get('content-type')?.includes('application/pdf'))throw new Error('Formato de relatório inválido.')
      const url=URL.createObjectURL(await r.blob())
      const a=document.createElement('a');a.href=url;a.download='relatorio-evolucao-clinica.pdf';a.click()
      window.setTimeout(()=>URL.revokeObjectURL(url),30000)
      setAviso('Relatório clínico baixado. Compartilhe somente com pessoas autorizadas.')
    }catch(e){if(e instanceof ErroApi&&[401,403].includes(e.status))bloquearFicha();else setErro(mensagem(e))}
    finally{setExportando(false)}
  }

  const nomeSelecionado=prontuario?.paciente.nomeCompleto
  useEffect(()=>{
    if(somenteLeitura || !id || !nomeSelecionado || ocupado) return
    let ativo=true, verificando=false
    async function verificar(){
      if(!ativo||verificando)return
      verificando=true
      try{
        let numero=1, encontrado=false, quantidade=0
        do{
          const r=await api<{dados:Paciente[];total:number}>('clinica/pacientes?'+new URLSearchParams({busca:nomeSelecionado!,pagina:String(numero)}))
          if(!ativo)return
          encontrado=r.dados.some(p=>p.id===id);quantidade=r.total;numero++
        }while(!encontrado&&(numero-1)*50<quantidade)
        if(!encontrado&&ativo){bloquearFicha();setPacientes(lista=>lista.filter(p=>p.id!==id));setTotal(n=>Math.max(0,n-1))}
      }catch(e){if(ativo&&e instanceof ErroApi&&[401,403].includes(e.status)) bloquearFicha()}
      finally{verificando=false}
    }
    const timer=window.setInterval(verificar,15000)
    window.addEventListener('focus',verificar)
    return()=>{ativo=false;clearInterval(timer);window.removeEventListener('focus',verificar)}
  },[somenteLeitura,id,nomeSelecionado,ocupado])

  const entradas=prontuario?.entradas??[]
  const finalizadas=entradas.filter(e=>e.situacao==='FINALIZADO')
  const plano=finalizadas.find(e=>e.tipo==='PLANO_TERAPEUTICO')
  const medicoes=finalizadas.filter(e=>typeof e.dadosClinicos?.dor==='number').slice().sort((a,b)=>a.criadaEm.localeCompare(b.criadaEm))
  const visiveis=entradas.filter(e=>filtro==='TODOS'||e.situacao===filtro)
  return <div className="m-prontuario-grid">
    <aside className="m-card m-prontuario-lista" aria-label="Lista de pacientes">
      <header className="m-prontuario-lista-head"><div><h2>{somenteLeitura?'Pacientes':'Meus pacientes'}</h2><p>{total} {total===1?'paciente':'pacientes'} {somenteLeitura?'encontrados':'com acesso'}</p></div><UsersRound size={20} aria-hidden="true"/></header>
      <form className="m-prontuario-busca" onSubmit={e=>{e.preventDefault();buscar().catch(e=>setErro(mensagem(e)))}}>
        <div className="m-search"><Search size={16} aria-hidden="true"/><input aria-label="Buscar paciente por nome" placeholder="Buscar paciente" value={busca} onChange={e=>setBusca(e.target.value)}/></div>
        <button className={secundario} type="submit" aria-label="Buscar"><Search size={17}/></button>
      </form>
      <div className="m-prontuario-pacientes" aria-busy={carregando}>
        {carregando?<p className="m-prontuario-muted" role="status">Carregando pacientes...</p>:pacientes.length?pacientes.map(p=><button key={p.id} type="button" disabled={ocupado} aria-pressed={p.id===id} aria-label={p.nomeCompleto+(!p.ativo?' (inativo)':'')} className={'m-prontuario-paciente'+(p.id===id?' ativo':'')} onClick={()=>abrir(p.id)}>
          <span className="m-avatar" aria-hidden="true">{iniciais(p.nomeCompleto)}</span><span className="m-prontuario-paciente-nome">{p.nomeCompleto}{!p.ativo&&<small>Inativo</small>}</span><ChevronRight size={16} aria-hidden="true"/>
        </button>):<Empty title="Nenhum paciente encontrado" description="Verifique a pesquisa ou solicite o vínculo ao administrador."/>}
      </div>
      <footer className="m-prontuario-paginacao"><button className={secundario} disabled={pagina<=1||carregando} onClick={()=>buscar(pagina-1).catch(e=>setErro(mensagem(e)))} aria-label="Anterior"><ChevronLeft size={16}/></button><span>{pagina} / {Math.max(1,Math.ceil(total/50))}</span><button className={secundario} disabled={pagina*50>=total||carregando} onClick={()=>buscar(pagina+1).catch(e=>setErro(mensagem(e)))} aria-label="Próxima"><ChevronRight size={16}/></button></footer>
    </aside>
    <section className="m-prontuario-detalhe" aria-label="Ficha clínica">
      {erro&&<p role="alert" className="ux-erro">{erro}</p>}
      {aviso&&<div className="m-fin-success" role="status"><CheckCircle2 size={18}/>{aviso}</div>}
      {!prontuario?<div className="m-card m-prontuario-vazio">{ocupado?<p role="status">Carregando prontuário...</p>:<Empty title="Selecione um paciente" description="Escolha um paciente na lista para consultar o histórico, os questionários e os registros clínicos."/>}</div>:<>
        <div className="m-card m-prontuario-ficha">
          <div className="m-prontuario-identidade">
            <span className="m-prontuario-avatar" aria-hidden="true">{iniciais(prontuario.paciente.nomeCompleto)}</span>
            <div className="m-prontuario-nome"><span>PRONTUÁRIO DO PACIENTE</span><h2>{prontuario.paciente.nomeCompleto}</h2><div><Badge tone={prontuario.paciente.ativo?'green':'neutral'}>{prontuario.paciente.ativo?'Ativo':'Inativo'}</Badge><span className="m-prontuario-protegido"><ShieldCheck size={15}/> {somenteLeitura?'Consulta administrativa':'Acesso clínico autorizado'}</span></div></div>
            <div className="m-prontuario-acoes-ficha"><button type="button" className={secundario} disabled={ocupado||exportando} onClick={exportarPdf}><Download size={18}/> {exportando?'Gerando PDF...':'Exportar evolução em PDF'}</button>
            {!somenteLeitura&&prontuario.paciente.ativo&&<button type="button" className={botao} disabled={ocupado} onClick={()=>abrirEditor()}><Plus size={19}/> Novo registro</button>}</div>
          </div>
          <div className="m-prontuario-indicadores">
            <div><span>Registros finalizados</span><strong>{entradas.filter(e=>e.situacao==='FINALIZADO').length}</strong></div>
            <div><span>{somenteLeitura?'Rascunhos':'Meus rascunhos'}</span><strong>{entradas.filter(e=>e.situacao==='RASCUNHO').length}</strong></div>
            <div><span>Pré-consultas respondidas</span><strong>{prontuario.formularios.length}</strong></div>
          </div>
        </div>
        {(plano||medicoes.length>0)&&<div className="m-card m-clinico-resumo">
          <h3>Acompanhamento clínico</h3>
          {plano&&<div><strong>Plano terapêutico mais recente</strong><p>{plano.dadosClinicos?.objetivos??plano.texto}</p><p>{plano.dadosClinicos?.frequencia??'Frequência não informada'} · {plano.dadosClinicos?.sessoesPrevistas??'—'} sessões previstas</p><p>{finalizadas.filter(e=>e.tipo==='EVOLUCAO'&&e.criadaEm>=plano.criadaEm).length} registros de evolução desde o plano (não equivale a sessões únicas).</p></div>}
          {medicoes.length>0&&<div><strong>Escala de dor registrada</strong><div className="m-clinico-medicoes">{medicoes.slice(-10).map(e=><div key={e.id}><span>{data(e.criadaEm)}</span><meter min={0} max={10} value={e.dadosClinicos!.dor!}/><strong>{e.dadosClinicos!.dor}/10</strong></div>)}</div><small>Valores informados pelo profissional; não constituem percentual de recuperação.</small></div>}
        </div>}
        {somenteLeitura&&<div className="m-clinical-notice m-prontuario-leitura"><ShieldCheck size={19}/><div><strong>Consulta administrativa auditada</strong><p>Somente o profissional responsável pode criar e finalizar registros clínicos.</p></div></div>}
        <div className="m-card m-prontuario-conteudo">
          <nav className="m-fin-navigation m-prontuario-nav" aria-label="Seções do prontuário">
            <button type="button" className={visao==='historico'?'active':''} aria-pressed={visao==='historico'} disabled={ocupado} onClick={()=>setVisao('historico')}><ClipboardList size={18}/> Histórico clínico <span>{entradas.length}</span></button>
            <button type="button" className={visao==='formularios'?'active':''} aria-pressed={visao==='formularios'} disabled={ocupado} onClick={()=>setVisao('formularios')}><FileText size={18}/> Pré-consulta <span>{prontuario.formularios.length}</span></button>
            <button type="button" className={visao==='anexos'?'active':''} aria-pressed={visao==='anexos'} disabled={ocupado} onClick={()=>setVisao('anexos')}><FileText size={18}/> Anexos privados</button>
          </nav>
          {visao==='anexos'?<div className="m-prontuario-corpo">
            <header className="m-prontuario-secao-head"><div><h3>Exames e documentos</h3><p>Arquivos confidenciais, acessíveis apenas a usuários autorizados.</p></div></header>
            {erroAnexo&&<p role="alert" className="ux-erro">{erroAnexo}</p>}
            {!somenteLeitura&&prontuario.paciente.ativo&&<div className="m-clinico-anexar"><label className="m-field"><span className="m-field-label">Adicionar PDF ou imagem (até 5 MB)</span><input type="file" accept="application/pdf,image/jpeg,image/png" disabled={ocupado} onChange={e=>setArquivo(e.target.files?.[0]??null)}/></label>{arquivo&&<span>{arquivo.name}</span>}<button type="button" className={botao} disabled={!arquivo||ocupado||anexando} onClick={enviarAnexo}>{anexando?'Enviando...':'Salvar anexo'}</button></div>}
            {carregandoAnexos?<p role="status">Carregando anexos...</p>:anexos.length?anexos.map(a=><article key={a.id} className="m-clinico-anexo"><FileText size={20}/><div><strong>{a.nome}</strong><p>{a.autorNome} · {data(a.criadoEm)} · {Math.max(1,Math.ceil(a.tamanho/1024))} KB</p></div><button type="button" className={secundario} disabled={ocupado} onClick={()=>baixarAnexo(a)}><Download size={16}/> Baixar</button></article>):<Empty title="Nenhum anexo" description="Exames e documentos anexados aparecerão aqui."/>}
          </div>:visao==='historico'?<div className="m-prontuario-corpo">
            <header className="m-prontuario-secao-head"><div><h3>Histórico clínico</h3><p>Registros do mais recente ao mais antigo.</p></div><label className="m-prontuario-filtro">Status<select className="m-input" value={filtro} onChange={e=>setFiltro(e.target.value)}><option value="TODOS">Todos os registros</option><option value="FINALIZADO">Finalizados</option><option value="RASCUNHO">Rascunhos</option></select></label></header>
            {visiveis.length?<div className="m-prontuario-timeline">{visiveis.map(item=><article key={item.id} className="m-prontuario-evento">
              <span className="m-prontuario-evento-icone" aria-hidden="true">{item.situacao==='FINALIZADO'?<CheckCircle2 size={18}/>:<FileText size={18}/>}</span>
              <div className="m-prontuario-evento-corpo"><header><div><h4>{tipos.find(t=>t[0]===item.tipo)?.[1]??item.tipo}</h4><p>{item.autorNome??'Autor cadastrado'}{item.autorRegistro&&' · '+item.autorRegistro} · <time dateTime={item.finalizadaEm??item.criadaEm}>{data(item.finalizadaEm??item.criadaEm)}</time></p></div><Badge tone={item.situacao==='FINALIZADO'?'green':'amber'}>{item.situacao==='FINALIZADO'?'Finalizado':'Rascunho'}</Badge></header>
              {!!item.registroOriginalId&&<p className="m-prontuario-muted">Referência ao registro original: {item.registroOriginalId}</p>}
              {item.dadosClinicos&&<dl className="m-clinico-campos">{Object.entries(item.dadosClinicos).filter(([,v])=>v!==undefined&&v!=='').map(([k,v])=><div key={k}><dt>{rotulosClinicos[k as keyof DadosClinicos]??k}</dt><dd>{String(v)}</dd></div>)}</dl>}
              <p className="m-prontuario-texto">{item.texto}</p>
              {!somenteLeitura&&item.situacao==='RASCUNHO'&&item.autorId===prontuario.usuarioId&&prontuario.paciente.ativo&&<button type="button" className="m-btn secondary m-prontuario-acao" disabled={ocupado} onClick={()=>abrirEditor(item)}><Pencil size={15}/> Editar rascunho</button>}
              {!somenteLeitura&&item.situacao==='FINALIZADO'&&prontuario.paciente.ativo&&<div className="m-prontuario-correcao"><span>Registro protegido contra alterações.</span><button type="button" className="m-btn secondary m-prontuario-acao" disabled={ocupado} onClick={()=>corrigirRegistro(item)}><Pencil size={15}/> Corrigir / complementar</button></div>}
              </div>
            </article>)}</div>:<Empty title={entradas.length?'Nenhum registro neste filtro':'Nenhum registro clínico disponível'} description={entradas.length?'Selecione outro status para consultar o histórico.':somenteLeitura?'Os registros aparecerão após serem inseridos pelo profissional.':'Crie um novo registro para iniciar o acompanhamento.'}/>}
          </div>:<div className="m-prontuario-corpo">
            <header className="m-prontuario-secao-head"><div><h3>Formulários de pré-consulta</h3><p>Respostas autodeclaradas. Revise clinicamente antes de utilizar.</p></div></header>
            {prontuario.formularios.length?prontuario.formularios.map(f=><details key={f.id} className="m-prontuario-formulario">
              <summary><span className="m-prontuario-evento-icone"><FileText size={19}/></span><span><strong>{f.link.modelo.titulo} (v{f.link.modelo.versao})</strong><small>Respondido em {data(f.enviadaEm)}</small></span><Badge tone="green">Respondido</Badge><ChevronDown size={18}/></summary>
              <dl>{f.link.modelo.perguntas.map(p=><div key={p.id}><dt>{p.rotulo}</dt><dd>{f.respostas[p.id]===true?'Sim':f.respostas[p.id]===false?'Não':String(f.respostas[p.id]??'Não respondida')}</dd></div>)}</dl>
            </details>):<Empty title="Nenhum formulário respondido" description="As respostas dos questionários de pré-consulta aparecerão aqui."/>}
          </div>}
        </div>
      </>}
      {editor&&prontuario&&<Dialog wide title={referencia?'Corrigir / complementar registro':edicao?'Editar rascunho':'Novo registro clínico'} subtitle={prontuario.paciente.nomeCompleto} onClose={fecharEditor} footer={<>
        <button type="button" className={secundario} disabled={ocupado} onClick={fecharEditor}>Cancelar</button><button type="button" className={secundario} disabled={ocupado} onClick={()=>salvar(false)}><Save size={17}/> {edicao?'Salvar alterações':'Salvar rascunho'}</button><button type="button" className={botao} disabled={ocupado} onClick={()=>salvar(true)}><CheckCircle2 size={17}/> {referencia?'Finalizar adendo':'Finalizar registro'}</button>
      </>}>
        <form className="m-prontuario-editor" onSubmit={e=>{e.preventDefault();void salvar(false)}}>
          {erroEditor&&<p role="alert" className="ux-erro">{erroEditor}</p>}
          {referencia&&<div className="m-prontuario-referencia"><strong>Registro original — somente leitura</strong><span>{tipos.find(t=>t[0]===referencia.tipo)?.[1]} · {data(referencia.finalizadaEm??referencia.criadaEm)}</span><p>{referencia.texto}</p><small>A correção será salva como um adendo identificado, sem alterar o original.</small></div>}
          <label className="m-field"><span className="m-field-label">Tipo de registro</span><select value={tipo} disabled={ocupado||!!referencia} onChange={e=>{setTipo(e.target.value);setDadosClinicos({})}}>{tipos.map(t=><option key={t[0]} value={t[0]}>{t[1]}</option>)}</select></label>
          {!!camposPorTipo[tipo]?.length&&<fieldset className="m-clinico-editor"><legend>Dados clínicos estruturados</legend>{camposPorTipo[tipo].map(k=><label className="m-field" key={k}><span className="m-field-label">{rotulosClinicos[k]}</span>{['dor','sessoesPrevistas','sessaoNumero'].includes(k)?<input type="number" min={k==='dor'?0:1} max={k==='dor'?10:500} step={1} disabled={ocupado} value={dadosClinicos[k]??''} onChange={e=>setDadosClinicos(a=>({...a,[k]:e.target.value===''?undefined:Number(e.target.value)}))}/>:<textarea rows={2} maxLength={4000} disabled={ocupado} value={dadosClinicos[k]??''} onChange={e=>setDadosClinicos(a=>({...a,[k]:e.target.value}))}/>}</label>)}</fieldset>}
          <label className="m-field"><span className="m-field-label">Registro / observações</span><textarea maxLength={30000} rows={9} value={texto} disabled={ocupado} onChange={e=>setTexto(e.target.value)} placeholder={referencia?'Descreva a correção ou o complemento ao registro original.':'Registre as informações clínicas pertinentes ao atendimento.'}/></label>
          <div className="m-prontuario-editor-info"><span>Após finalizar, o registro não poderá ser alterado.</span><span>{texto.length.toLocaleString('pt-BR')} / 30.000</span></div>
        </form>
      </Dialog>}
    </section>
  </div>
}
