'use client'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { CalendarDays, Clock, Users, CheckCircle2, CalendarClock, RefreshCw } from 'lucide-react'
import { StatusPreConsulta, rotuloPreConsulta, marcaPreConsulta, type PreConsultaStatus } from '@/components/physio/pre-consulta-status'
import FullCalendar from '@fullcalendar/react'
import dayGridPlugin from '@fullcalendar/daygrid'
import timeGridPlugin from '@fullcalendar/timegrid'
import interactionPlugin from '@fullcalendar/interaction'
import type { DatesSetArg } from '@fullcalendar/core'
import { Badge, Dialog, Empty, ErrorNote, Metric, SectionHeader } from '@/components/physio/ui'
import { usePerfilSessao } from '@/lib/sessao-interface'

const locais:Record<string,string>={CLINICA:'Clínica',PILATES:'Pilates',DOMICILIO:'Domicílio'}
type Atendimento = { preConsulta?:PreConsultaStatus; localAtendimento:string|null; podeConsultarProntuario:boolean; id:string; inicioEm:string; fimEm:string; situacao:string; paciente:{id:string;nomeCompleto:string}; servico:{nome:string}; sala:{nome:string}|null }
const fuso='America/Sao_Paulo'
const diaLocal=(d:Date)=>new Intl.DateTimeFormat('en-CA',{timeZone:fuso,year:'numeric',month:'2-digit',day:'2-digit'}).format(d)
const somar=(d:string,n:number)=>new Date(Date.parse(d+'T12:00:00Z')+n*86400000).toISOString().slice(0,10)
const segunda=(d:string)=>somar(d,-((new Date(d+'T12:00:00Z').getUTCDay()+6)%7))
const dataBonita=(d:string)=>new Intl.DateTimeFormat('pt-BR',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'}).format(new Date(d+'T12:00:00Z'))
const hora=(d:string)=>new Intl.DateTimeFormat('pt-BR',{timeZone:fuso,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(d))
// Calendar uses UTC as a display-only civil clock, always showing São Paulo time regardless of device zone.
const civil=(d:string)=>diaLocal(new Date(d))+'T'+hora(d)+':00Z'
const status:Record<string,string>={AGENDADO:'Agendado',AGUARDANDO_CONFIRMACAO:'Aguardando confirmação',CONFIRMADO:'Confirmado',EM_ATENDIMENTO:'Em atendimento',CONCLUIDO:'Concluído',CANCELADO:'Cancelado',NAO_COMPARECEU:'Não compareceu'}
const aberto=(a:Atendimento)=>['AGENDADO','AGUARDANDO_CONFIRMACAO','CONFIRMADO','EM_ATENDIMENTO'].includes(a.situacao)
const cor:Record<string,string>={AGENDADO:'#2d668e',AGUARDANDO_CONFIRMACAO:'#956317',CONFIRMADO:'#18736a',EM_ATENDIMENTO:'#315b9b',CONCLUIDO:'#527361',CANCELADO:'#985464',NAO_COMPARECEU:'#985464'}
function tone(s:string){return s==='CONCLUIDO'||s==='CONFIRMADO'?'green':s==='CANCELADO'||s==='NAO_COMPARECEU'?'red':s==='AGUARDANDO_CONFIRMACAO'?'amber':'blue'}
export default function MinhaAgenda(){
 const perfil=usePerfilSessao()
 const calendario=useRef<FullCalendar>(null)
 const [compacto,setCompacto]=useState(false)
 const [dia,setDia]=useState(()=>diaLocal(new Date()))
 const [semana,setSemana]=useState(true)
 const [intervalo,setIntervalo]=useState(()=>({inicio:segunda(dia),fim:somar(segunda(dia),6)}))
 const [dados,setDados]=useState<Atendimento[]>([])
 const [carregando,setCarregando]=useState(true)
 const [erro,setErro]=useState('')
 const [revisao,setRevisao]=useState(0)
 const [selecionado,setSelecionado]=useState<string|null>(null)
 const inicio=semana?segunda(dia):dia
 const fim=somar(inicio,semana?6:0)
 useEffect(()=>{
  const media=window.matchMedia('(max-width: 790px)')
  const atualizar=()=>{setCompacto(media.matches);if(media.matches&&calendario.current?.getApi().view.type==='timeGridWeek')calendario.current.getApi().changeView('timeGridDay')}
  atualizar();media.addEventListener('change',atualizar);return()=>media.removeEventListener('change',atualizar)
 },[])
 useEffect(()=>{
  if(perfil!=='FISIOTERAPEUTA')return
  const c=new AbortController()
  setDados([]);setCarregando(true);setErro('')
  fetch('/api/sistema/clinica/minha-agenda?'+new URLSearchParams(intervalo),{cache:'no-store',signal:c.signal}).then(async r=>{const j=await r.json();if(!r.ok)throw Error(j.erro??'Não foi possível consultar a agenda.');return j.dados as Atendimento[]}).then(x=>{if(!c.signal.aborted)setDados(x)}).catch(e=>{if(!c.signal.aborted)setErro(e.message)}).finally(()=>{if(!c.signal.aborted)setCarregando(false)})
  return()=>c.abort()
 },[perfil,intervalo.inicio,intervalo.fim,revisao])
 useEffect(()=>{const atualizar=()=>{if(!document.hidden)setRevisao(n=>n+1)};window.addEventListener('focus',atualizar);const timer=window.setInterval(atualizar,60000);return()=>{window.removeEventListener('focus',atualizar);window.clearInterval(timer)}},[])
 function datasAlteradas(arg:DatesSetArg){
  const a=arg.startStr.slice(0,10),b=somar(arg.endStr.slice(0,10),-1)
  setIntervalo(atual=>atual.inicio===a&&atual.fim===b?atual:{inicio:a,fim:b})
  setSemana(arg.view.type==='timeGridWeek')
  const primeiro=arg.view.currentStart.toISOString().slice(0,10),ultimo=arg.view.currentEnd.toISOString().slice(0,10)
  const foco=arg.view.calendar.getDate().toISOString().slice(0,10)
  setDia(atual=>atual>=primeiro&&atual<ultimo?atual:foco)
  setSelecionado(null)
 }
 if(perfil!=='FISIOTERAPEUTA')return <Empty title="Agenda individual" description="Disponível para o fisioterapeuta."/>
 const periodo=dados.filter(a=>{const d=diaLocal(new Date(a.inicioEm));return d>=inicio&&d<=fim})
 const validos=periodo.filter(a=>a.situacao!=='CANCELADO'&&a.situacao!=='NAO_COMPARECEU')
 const pendentes=periodo.filter(aberto)
 const proximos=pendentes.filter(a=>+new Date(a.fimEm)>Date.now()).sort((a,b)=>a.inicioEm.localeCompare(b.inicioEm))
 const dias=Array.from({length:semana?7:1},(_,i)=>somar(inicio,i))
 const eventos=dados.map(a=>({id:a.id,title:(marcaPreConsulta(a.preConsulta)?marcaPreConsulta(a.preConsulta)+' ':'')+a.paciente.nomeCompleto+' · '+a.servico.nome,extendedProps:{preConsulta:a.preConsulta},start:civil(a.inicioEm),end:civil(a.fimEm),backgroundColor:cor[a.situacao]??'#64748b',borderColor:cor[a.situacao]??'#64748b',interactive:true}))
 const detalhe=dados.find(a=>a.id===selecionado)
 return <div className="m-modulo m-minha-agenda">
  <SectionHeader eyebrow="GESTÃO CLÍNICA" title="Minha agenda" description="Acompanhe seus atendimentos, horários e pacientes." actions={<Link className="m-btn secondary" href="/sistema/prontuario">Meus prontuários</Link>}/>
  {erro&&<ErrorNote message={erro}/>}
  <div className="m-metrics compact m-minha-agenda-metrics">
   <Metric label="Pacientes" value={carregando||erro?'-':new Set(validos.map(a=>a.paciente.id)).size} caption={carregando||erro?'No período selecionado':validos.length+' atendimento(s) no período'} icon={<CalendarDays size={19}/>}/>
   <Metric label="A atender" value={carregando||erro?'-':pendentes.length} caption="Agendados ou em andamento" icon={<Users size={19}/>} accent="blue"/>
   <Metric label="Concluídos" value={carregando||erro?'-':periodo.filter(a=>a.situacao==='CONCLUIDO').length} caption="Atendimentos realizados" icon={<CheckCircle2 size={19}/>} accent="teal"/>
   <Metric label="Cancelados / faltas" value={carregando||erro?'-':periodo.length-validos.length} caption="Não realizados" icon={<CalendarClock size={19}/>} accent="amber"/>
  </div>
  <section className="m-card m-agenda-card m-minha-agenda-cal">
   <div className="m-card-head"><div><h2>Calendário de atendimentos</h2><p>Consulte sua agenda por mês, semana ou dia. Selecione um atendimento para ver os detalhes.</p></div><button className="m-btn secondary" aria-label="Atualizar agenda" onClick={()=>setRevisao(n=>n+1)}><RefreshCw size={17}/> Atualizar</button></div>
   <div className="m-agenda-legend"><span className="m-legend-title">Situação</span>{['AGENDADO','AGUARDANDO_CONFIRMACAO','CONFIRMADO','EM_ATENDIMENTO','CONCLUIDO','CANCELADO'].map(s=><span key={s}><i style={{background:cor[s]}}/>{s==='CANCELADO'?'Cancelado / falta':status[s]}</span>)}</div>
   <p className="m-pre-consulta-legenda">Pré-avaliação: ✓ respondida · ◷ aguardando resposta ou parcial · ! link indisponível</p>
        <div className="m-cal-wrap" aria-busy={carregando}>
    {carregando&&<p className="m-minha-agenda-carregando" role="status">Atualizando calendário...</p>}
    <FullCalendar ref={calendario} plugins={[dayGridPlugin,timeGridPlugin,interactionPlugin]} initialView="timeGridWeek" initialDate={dia} locale="pt-br" timeZone="UTC" now={()=>civil(new Date().toISOString())} firstDay={1} headerToolbar={{left:'prev,next today',center:'title',right:compacto?'dayGridMonth,timeGridDay':'dayGridMonth,timeGridWeek,timeGridDay'}} buttonText={{today:'Hoje',month:'Mês',week:'Semana',day:'Dia'}} allDaySlot={false} slotMinTime="00:00:00" slotMaxTime="24:00:00" slotDuration="00:30:00" scrollTime="07:00:00" nowIndicator editable={false} selectable={false} events={eventos} datesSet={datasAlteradas} dateClick={arg=>{setDia(arg.dateStr.slice(0,10));setSelecionado(null)}} eventDidMount={arg=>{arg.el.title=rotuloPreConsulta(arg.event.extendedProps.preConsulta)}} eventClick={arg=>{setDia(arg.event.startStr.slice(0,10));setSelecionado(arg.event.id)}} dayCellClassNames={arg=>arg.date.toISOString().slice(0,10)===dia?['m-minha-agenda-dia-selecionado']:[]} height={compacto?600:690} dayMaxEvents={3} eventTimeFormat={{hour:'2-digit',minute:'2-digit',hour12:false}}/>
   </div>
  </section>
  {!carregando&&!erro&&<>
   {proximos[0]&&<div className="m-card m-minha-agenda-proximo"><Clock size={22}/><div><small>PRÓXIMO ATENDIMENTO DO PERÍODO</small><h2>{proximos[0].paciente.nomeCompleto}</h2><p>{dataBonita(diaLocal(new Date(proximos[0].inicioEm)))} · {hora(proximos[0].inicioEm)} · {proximos[0].servico.nome}</p></div></div>}
   <section className="m-card"><div className="m-card-head"><div><h2>{semana?'Atendimentos da semana':'Atendimentos do dia'}</h2><p>{semana?dataBonita(inicio)+' a '+dataBonita(fim):dataBonita(dia)} · Horário de Brasília. Alterações pela recepção.</p></div></div>
    {dias.map(d=>{const itens=periodo.filter(a=>diaLocal(new Date(a.inicioEm))===d);return <section className="m-minha-agenda-dia" key={d}><h3>{dataBonita(d)}</h3>{itens.length?itens.map(a=><article className="m-minha-agenda-item" key={a.id}><div className="m-minha-agenda-hora"><strong>{hora(a.inicioEm)}</strong><span>{hora(a.fimEm)}</span></div><div><strong>{a.paciente.nomeCompleto}</strong><p>{a.servico.nome}{a.localAtendimento?' · '+locais[a.localAtendimento]:''}{a.sala?' · '+a.sala.nome:''}</p><StatusPreConsulta status={a.preConsulta}/></div><Badge tone={tone(a.situacao)}>{status[a.situacao]??a.situacao}</Badge></article>):<p className="m-minha-agenda-vazio">Nenhum atendimento neste dia.</p>}</section>})}
   </section>
  </>}
  {detalhe&&<Dialog title="Detalhes do atendimento" subtitle={detalhe.paciente.nomeCompleto} onClose={()=>setSelecionado(null)} footer={<button className="m-btn secondary" onClick={()=>setSelecionado(null)}>Fechar</button>}><div className="m-minha-agenda-detalhes"><Badge tone={tone(detalhe.situacao)}>{status[detalhe.situacao]??detalhe.situacao}</Badge><div className="m-pre-consulta-panel"><strong>Pré-avaliação deste atendimento</strong><StatusPreConsulta status={detalhe.preConsulta} detalhes/></div><p><strong>Data:</strong> {dataBonita(diaLocal(new Date(detalhe.inicioEm)))}</p><p><strong>Horário:</strong> {hora(detalhe.inicioEm)} – {hora(detalhe.fimEm)}</p><p><strong>Procedimento:</strong> {detalhe.servico.nome}</p><p><strong>Local:</strong> {locais[detalhe.localAtendimento??'']??'Não informado'}</p><p><strong>Sala:</strong> {detalhe.sala?.nome??'Não definida'}</p>{detalhe.podeConsultarProntuario?<Link href={'/sistema/prontuario?pacienteId='+encodeURIComponent(detalhe.paciente.id)} className="m-btn primary">Consultar prontuário do paciente</Link>:<p role="status" className="m-clinical-notice">Acesso clínico bloqueado ou atendimento sem autorização vigente. Consulte a administração.</p>}</div></Dialog>}
 </div>
}
