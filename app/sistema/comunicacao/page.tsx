'use client'
import { QRCodeSVG } from 'qrcode.react'
import {usePerfilSessao} from '@/lib/sessao-interface'
import { useEffect,useState,type FormEvent } from 'react'
import Link from 'next/link'
import {MessageCircle,Send,ChevronDown,Settings2,Clock3} from 'lucide-react'
import {SectionHeader,Empty,Badge,Table,Dialog,ErrorNote} from '@/components/physio/ui'

const tipos=[
  {id:'CONFIRMACAO_AGENDA',nome:'Confirmação de atendimento',dias:2,mensagem:'Olá, {nome}! Aqui é do {clinica}. Podemos confirmar seu compromisso de {data}, às {hora}?'},
  {id:'LEMBRETE_AGENDA',nome:'Lembrete de atendimento',dias:1,mensagem:'Olá, {nome}! Lembramos do seu compromisso de {data}, às {hora}, no {clinica}.'},
  {id:'COBRANCA',nome:'Lembrete de vencimento',dias:1,mensagem:'Olá, {nome}! Aqui é do {clinica}. Temos um lembrete administrativo para {data}. Entre em contato se precisar de ajuda.'},
  {id:'RENOVACAO',nome:'Lembrete de renovação',dias:15,mensagem:'Olá, {nome}! Aqui é do {clinica}. Podemos conversar sobre a renovação prevista para {data}?'},
  {id:'ANIVERSARIO',nome:'Mensagem de aniversário',dias:0,mensagem:'Olá, {nome}! A equipe do {clinica} deseja um feliz aniversário e um ótimo dia!'},
  {id:'SATISFACAO',nome:'Pesquisa de satisfação',dias:1,mensagem:'Olá, {nome}! Aqui é do {clinica}. Como foi sua experiência com nosso atendimento? Sua opinião é importante para nós.'},
]
const estados:Record<string,string>={PENDENTE:'Pendente',ENVIADA_MANUALMENTE:'Envio manual registrado',EM_ENVIO:'Processando',ACEITA_PROVEDOR:'Aceita pelo provedor',REVISAO_NECESSARIA:'Conferir no provedor',CANCELADA:'Cancelada'}
type Regra={tipo:string;ativa:boolean;envioAutomatico:boolean;antecedenciaDias:number;mensagem:string}
type Automacao={modo:'manual'|'fila'|'envio';provedorConfigurado:boolean;envioHabilitado:boolean}
type Item={motivoRevisao:string|null;idProvedor:string|null;tentativaEm:string|null;id:string;tipo:string;paciente:{nomeCompleto:string};referenciaData:string;situacao:string;criadaEm:string;enviadaEm:string|null;canceladaEm:string|null}
type Preparada={telefone:string;mensagem:string}
const campo = 'm-input mt-1 w-full'
const botao = 'm-btn primary'
const secundario = 'm-btn secondary'
const falha=(e:unknown)=>e instanceof Error?e.message:'Falha na operação'
async function api<T>(rota:string,metodo='GET',corpo?:object):Promise<T>{
  const r=await fetch('/api/sistema/'+rota,{method:metodo,cache:'no-store',headers:{'Content-Type':'application/json'},...(corpo?{body:JSON.stringify(corpo)}:{})})
  const j=await r.json();if(!r.ok)throw new Error(j.erro||'Operação indisponível');return j
}
type Conexao={estado:'conectado'|'aguardando'|'desconectado';qr?:string}
function ConexaoWhatsApp(){
  const [estado,setEstado]=useState<Conexao>({estado:'desconectado'})
  const [erro,setErro]=useState('')
  const [ocupado,setOcupado]=useState(false)
  async function consultar(acao:string){
    return (await api<{dados:Conexao}>('comunicacao/pareamento','POST',{acao})).dados
  }
  useEffect(()=>{
    let ativo=true
    let timer:ReturnType<typeof setTimeout>
    async function atualizar(){
      try{
        const dados=await consultar('consultar')
        if(!ativo)return
        setEstado(dados)
        if(dados.estado==='aguardando')timer=setTimeout(atualizar,3000)
        else if(estado.estado==='aguardando'&&dados.estado==='desconectado')setErro('A conexão expirou ou falhou. Gere outro código.')
      }catch(e){if(ativo){setErro(falha(e));setEstado({estado:'desconectado'})}}
    }
    if(!ocupado)void atualizar()
    return ()=>{ativo=false;clearTimeout(timer)}
  },[estado.estado,ocupado])
  async function alterar(){
    setOcupado(true);setErro('')
    try{setEstado(await consultar(estado.estado==='desconectado'?'iniciar':'desconectar'))}
    catch(e){setErro(falha(e))}finally{setOcupado(false)}
  }
  return <div className="mt-4 space-y-3">
    {estado.estado==='aguardando'&&<div className="flex flex-wrap items-center gap-4">
      {estado.qr?<QRCodeSVG value={estado.qr} size={232} marginSize={4} title="QR Code do WhatsApp"/>:<p role="status">Gerando QR Code…</p>}
      <p className="text-sm">No WhatsApp de teste, abra Aparelhos conectados, toque em Conectar aparelho e escaneie o código.</p>
    </div>}
    {estado.estado==='conectado'&&<p role="status">WhatsApp conectado</p>}
    <p className="text-sm ux-secundario">Conexão temporária para testes. Use um número de teste. O envio continua manual. Ao terminar, remova o aparelho pelo celular.</p>
    <button className={estado.estado==='desconectado'?botao:secundario} disabled={ocupado} onClick={alterar}>{estado.estado==='conectado'?'Desconectar WhatsApp':estado.estado==='aguardando'?'Cancelar conexão':'Conectar WhatsApp'}</button>
    {erro&&<ErrorNote message={erro}/>}
  </div>
}
const formatar=(s:string)=>s.includes('T')?new Date(s).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'}):s.split('-').reverse().join('/')
export default function Comunicacao(){
  const [aba,setAba]=useState('fila')
  const perfil=usePerfilSessao()
  const [regras,setRegras]=useState<Regra[]>([])
  const [automacao,setAutomacao]=useState<Automacao|null>(null)
  const [fila,setFila]=useState<Item[]>([])
  const [situacao,setSituacao]=useState('PENDENTE')
  const [pagina,setPagina]=useState(1)
  const [total,setTotal]=useState(0)
  const [ocupado,setOcupado]=useState(false)
  const [erro,setErro]=useState('')
  const [aviso,setAviso]=useState('')
  const [preparada,setPreparada]=useState<{id:string;dados:Preparada}|null>(null)
  async function carregar(estado=situacao,p=pagina){
    const r=await api<{dados:Item[];total:number}>('comunicacao/fila?'+new URLSearchParams({situacao:estado,pagina:String(p)}))
    setFila(r.dados);setTotal(r.total);setPagina(p)
  }
  async function carregarRegras(){setRegras((await api<{dados:Regra[]}>('comunicacao/regras')).dados)}
  useEffect(()=>{
    if(perfil==='ADMINISTRADOR'||perfil==='RECEPCAO')carregar().catch(e=>setErro(falha(e)))
    if(perfil==='ADMINISTRADOR')api<{dados:Automacao}>('comunicacao/automacao').then(r=>setAutomacao(r.dados)).catch(e=>setErro(falha(e)))
  },[perfil])
  useEffect(()=>{if(aba==='regras'&&perfil==='ADMINISTRADOR')carregarRegras().catch(e=>setErro(falha(e)))},[aba,perfil])
  async function executar(fn:()=>Promise<unknown>,mensagem:string){
    setOcupado(true);setErro('');setAviso('')
    try{await fn();setAviso(mensagem);await carregar()}
    catch(e){setErro(falha(e))}
    finally{setOcupado(false)}
  }
  async function gerar(){
    setOcupado(true);setErro('');setAviso('')
    try{const r=await api<{dados:{criadas:number}}>('comunicacao/gerar','POST',{});setSituacao('PENDENTE');setPreparada(null);await carregar('PENDENTE',1);setAviso(r.dados.criadas ? 'Novas pendências na fila: '+r.dados.criadas+'. Nenhuma mensagem foi enviada.' : 'Nenhuma nova pendência encontrada.')}
    catch(e){setErro(falha(e))}
    finally{setOcupado(false)}
  }
  async function salvar(e:FormEvent<HTMLFormElement>,tipo:string){
    e.preventDefault();const f=new FormData(e.currentTarget)
    await executar(async()=>{await api('comunicacao/regras/'+tipo,'PATCH',{ativa:f.get('ativa')==='on',envioAutomatico:f.get('ativa')==='on'&&f.get('automatico')==='on',antecedenciaDias:tipo==='ANIVERSARIO'?0:Number(f.get('dias')),mensagem:String(f.get('mensagem'))});await carregarRegras()},'Regra salva.')
  }
  async function preparar(id:string){
    setOcupado(true);setErro('');setPreparada(null)
    try{const r=await api<{dados:Preparada}>('comunicacao/fila/'+id+'/preparar','POST',{});setPreparada({id,dados:r.dados})}
    catch(e){setErro(falha(e))}
    finally{setOcupado(false)}
  }
  return <div className="m-modulo space-y-5">
    <SectionHeader eyebrow="COMUNICAÇÃO" title="Comunicação" description="Automatize lembretes e acompanhe o histórico de comunicação."/>
    {perfil==='ADMINISTRADOR'&&automacao&&<section className="m-card"><div className="m-card-head mb-0!"><div><h2>Automação de WhatsApp</h2><p>{automacao.envioHabilitado?'Envio habilitado no servidor. Apenas regras autorizadas para envio automático serão processadas.':automacao.modo==='fila'?'Fila gerada automaticamente a cada minuto. Envio externo desativado.':'Prepare a mensagem na fila e conclua o envio pelo WhatsApp.'}</p></div><Badge tone={automacao.envioHabilitado?'green':'amber'}>{automacao.envioHabilitado?'Envio habilitado':automacao.modo==='fila'?'Fila automática':'Modo manual'}</Badge></div><ConexaoWhatsApp/></section>}
    {erro&&<p role="alert" className="rounded-lg bg-white p-3 ux-erro">{erro}</p>}{aviso&&<p role="status" className="rounded-lg bg-white p-3 ux-sucesso">{aviso}</p>}
    {perfil==='ADMINISTRADOR'&&<nav className="m-segmented m-subtabs" aria-label="Seções de comunicação"><button aria-pressed={aba==='fila'} className={aba==='fila'?'active':''} onClick={()=>{setAba('fila');setPreparada(null)}}>Fila de mensagens</button><button aria-pressed={aba==='regras'} className={aba==='regras'?'active':''} onClick={()=>{setAba('regras');setPreparada(null)}}>Regras e mensagens</button></nav>}
    {aba==='fila'&&['ADMINISTRADOR','RECEPCAO'].includes(perfil)&&<section className="space-y-4 m-card">
      <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-semibold">Fila de mensagens</h2><div className="flex flex-wrap gap-2"><button className={secundario} disabled={ocupado} onClick={()=>carregar().catch(e=>setErro(falha(e)))}>Atualizar fila</button><button className={botao} disabled={ocupado} onClick={gerar}>Gerar pendências</button></div></div>
      <p className="text-sm ux-secundario">Somente pacientes com autorização de contato vigente. Mensagens automáticas têm controle de duplicidade. Aceite do provedor não comprova entrega. Tentativas incertas exigem conferência manual, sem reenvio automático.</p>
      <select aria-label="Situação da fila" className="m-input m-compact-select" value={situacao} onChange={e=>{setSituacao(e.target.value);setPreparada(null);carregar(e.target.value,1).catch(e=>setErro(falha(e)))}}><option value="PENDENTE">Pendentes</option><option value="ENVIADA_MANUALMENTE">Envios manuais</option><option value="ACEITA_PROVEDOR">Aceitas pelo provedor</option><option value="EM_ENVIO">Processando</option><option value="REVISAO_NECESSARIA">Revisão necessária</option><option value="CANCELADA">Canceladas</option></select>
      <Table rows={fila} externa columns={[{label:'Paciente',cell:m=><strong>{m.paciente.nomeCompleto}</strong>},{label:'Mensagem',cell:m=><div className="m-two-line"><strong>{tipos.find(t=>t.id===m.tipo)?.nome}</strong><small>{formatar(m.referenciaData)}</small>{m.motivoRevisao&&<small>{m.motivoRevisao}</small>}{m.idProvedor&&<small>Ref. do provedor: {m.idProvedor}</small>}</div>},{label:'Situação',cell:m=><Badge tone={['PENDENTE','REVISAO_NECESSARIA','EM_ENVIO'].includes(m.situacao)?'amber':['ENVIADA_MANUALMENTE','ACEITA_PROVEDOR'].includes(m.situacao)?'green':'neutral'}>{estados[m.situacao]??m.situacao}</Badge>}]} actions={m=>m.situacao==='PENDENTE'&&<><button className="m-btn primary m-fin-small" disabled={ocupado} onClick={()=>preparar(m.id)}>Preparar</button><button className="m-btn secondary m-fin-small" disabled={ocupado} onClick={()=>{if(window.confirm('Cancelar esta pendência?'))void executar(async()=>{await api('comunicacao/fila/'+m.id+'/cancelar','PATCH',{});setPreparada(null)},'Pendência cancelada.')}}>Cancelar</button></>}/>
      {preparada&&<Dialog title="Conferir mensagem" subtitle="Envio manual pelo WhatsApp" onClose={()=>setPreparada(null)} footer={<><button className={secundario} onClick={()=>setPreparada(null)}>Fechar</button><button className={botao} disabled={ocupado} onClick={()=>{if(window.confirm('Você conferiu o destinatário e enviou manualmente esta mensagem?'))void executar(async()=>{await api('comunicacao/fila/'+preparada.id+'/enviada','PATCH',{});setPreparada(null)},'Envio manual registrado.')}}>Registrar envio</button></>}><div className="m-message-preview"><strong>Destinatário +{preparada.dados.telefone}</strong><p>{preparada.dados.mensagem}</p><a href={'https://wa.me/'+preparada.dados.telefone+'?text='+encodeURIComponent(preparada.dados.mensagem)} target="_blank" rel="noopener noreferrer" className={botao}><MessageCircle size={17}/> Abrir WhatsApp</a>{erro&&<ErrorNote message={erro}/>}</div></Dialog>}
      <div className="flex gap-3"><button className={secundario} disabled={pagina<=1} onClick={()=>carregar(situacao,pagina-1).catch(e=>setErro(falha(e)))}>Anterior</button><button className={secundario} disabled={pagina*50>=total} onClick={()=>carregar(situacao,pagina+1).catch(e=>setErro(falha(e)))}>Próxima</button></div>
    </section>}
    {perfil==='ADMINISTRADOR'&&aba==='regras'&&<section className="space-y-4 m-card"><div className="m-card-head"><div><h2>Regras de comunicação</h2><p>Selecione uma regra para revisar a mensagem e configurar o envio.</p></div></div>
      {tipos.map(t=>{
        const r=regras.find(x=>x.tipo===t.id)
        const dias=r?.antecedenciaDias??t.dias
        const prazo=t.id==='ANIVERSARIO'?'No aniversário':dias===0?'No mesmo dia':dias+(dias===1?' dia':' dias')+(t.id==='SATISFACAO'?' após o atendimento':' antes')
        return <details className="m-regra" name="regras-comunicacao" key={t.id}>
          <summary>
            <span><strong>{t.nome}</strong><small>{prazo}</small></span>
            <Badge tone={r?.ativa?'green':'neutral'}>{r?.ativa?'Ativa':'Inativa'}</Badge>
            <ChevronDown size={18} aria-hidden/>
          </summary>
          <form key={t.id+String(r?.antecedenciaDias)+String(r?.ativa)+String(r?.envioAutomatico)+r?.mensagem} className="m-rule-card space-y-3" onSubmit={e=>salvar(e,t.id)}>
            <label className="flex gap-2 text-sm"><input type="checkbox" name="ativa" defaultChecked={r?.ativa??false}/>Habilitar geração de pendências</label><label className="flex gap-2 text-sm"><input type="checkbox" name="automatico" defaultChecked={r?.envioAutomatico??false}/> Autorizar envio automático desta regra quando o provedor estiver habilitado</label>{t.id!=='ANIVERSARIO'&&<label className="block text-sm">{t.id==='SATISFACAO'?'Dias após atendimento concluído':'Antecedência em dias'}<input name="dias" type="number" min={0} max={30} required className={campo} defaultValue={r?.antecedenciaDias??t.dias}/></label>}
            <p className="text-sm ux-secundario">Evite dados clínicos, valores e informações sensíveis. Use <code>{'{nome}, {data}, {hora}, {clinica}'}</code> para personalizar a mensagem.</p>
            <label className="block text-sm">Mensagem<textarea name="mensagem" rows={3} minLength={5} maxLength={600} required className={campo} defaultValue={r?.mensagem??t.mensagem}/></label><button className={botao} disabled={ocupado}>Salvar regra</button>
          </form>
        </details>
      })}
    </section>}
    {perfil==='FISIOTERAPEUTA'&&<p>Área reservada à equipe administrativa.</p>}
    {!perfil&&!erro&&<p>Verificando sessão...</p>}
  </div>
}
