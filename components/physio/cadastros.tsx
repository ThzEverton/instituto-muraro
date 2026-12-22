'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Plus, Edit3, Archive, X } from 'lucide-react'
import {SectionHeader, Badge, Table, SearchFilter, PillButton, ErrorNote, Dialog, Inputs, type FieldDef} from '@/components/physio/ui'
import {money} from '@/lib/physio-model'

type Tipo = 'profissionais' | 'servicos'
type Profissional = {
  id: string; nome: string; especialidade: string; crefito: string | null;
  telefone: string | null; email: string | null; corAgenda: string | null; ativo: boolean;
  servicos: { servicoId: string }[];
  expedientes: { diaSemana: number; inicioMinuto: number; fimMinuto: number }[];
}
type Servico = {
  id: string; nome: string; categoria: string | null; descricao: string | null;
  duracaoMinutos: number; valorCentavos: number; custoDiretoCentavos:number|null; capacidade: number; ativo: boolean;
  profissionais: { profissionalId: string }[];
}
type Registro = Profissional | Servico
type Formulario = {
  nome: string; especialidade: string; crefito: string; telefone: string; email: string;
  corAgenda: string; categoria: string; descricao: string; duracaoMinutos: string;
  valorCentavos: string; custoDiretoCentavos:string; capacidade: string; vinculos: string[];
  expedientes: { diaSemana: number; inicioMinuto: number; fimMinuto: number }[];
}
const vazio: Formulario = {
  nome: '', especialidade: '', crefito: '', telefone: '', email: '', corAgenda: '#2b668f',
  categoria: '', descricao: '', duracaoMinutos: '50', valorCentavos: '0', custoDiretoCentavos:'', capacidade: '1',
  vinculos: [], expedientes: [],
}
const dias = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']

async function api<T>(rota: string, opcoes?: RequestInit): Promise<T> {
  const resposta = await fetch(`/api/sistema/${rota}`, {
    ...opcoes, headers: { 'Content-Type': 'application/json', ...opcoes?.headers }, cache: 'no-store',
  })
  const corpo = await resposta.json()
  if (!resposta.ok) throw new Error(corpo.erro || 'Falha na operação')
  return corpo
}

function Disponibilidade({turnos}:{turnos:Profissional['expedientes']}) {
  const faixas: {inicio:number; fim:number; horas:string}[] = []
  for (let dia=1; dia<=7; dia++) {
    const horas = turnos.filter(t=>t.diaSemana===dia%7)
      .sort((a,b)=>a.inicioMinuto-b.inicioMinuto)
      .map(t=>horario(t.inicioMinuto)+'–'+horario(t.fimMinuto)).join(' · ')
    if (!horas) continue
    const anterior = faixas.at(-1)
    if (anterior && anterior.fim===dia-1 && anterior.horas===horas) anterior.fim=dia
    else faixas.push({inicio:dia,fim:dia,horas})
  }
  if (!faixas.length) return <span className="ux-secundario">Não cadastrada</span>
  const linhas = faixas.map(({inicio,fim,horas})=>
    <div key={inicio} className="m-two-line">
      <strong>{dias[inicio%7]}{fim!==inicio && ' a '+dias[fim%7].toLowerCase()}</strong>
      <small className="ux-secundario">{horas}</small>
    </div>)
  return <div className="space-y-2">{linhas[0]}
    {linhas.length>1 && <details className="space-y-2">
      <summary className="cursor-pointer text-xs font-medium ux-secundario">Outros horários ({linhas.length-1})</summary>
      {linhas.slice(1)}
    </details>}
  </div>
}

function horario(minutos: number) {
  return `${String(Math.floor(minutos / 60)).padStart(2, '0')}:${String(minutos % 60).padStart(2, '0')}`
}
function minutos(hora: string) {
  const [h, m] = hora.split(':').map(Number)
  return h * 60 + m
}

export default function Cadastros({tipo}:{tipo:Tipo}) {
  const [profissionais, setProfissionais] = useState<Profissional[]>([])
  const [servicos, setServicos] = useState<Servico[]>([])
  const [formulario, setFormulario] = useState<Formulario>(vazio)
  const [edicaoId, setEdicaoId] = useState<string | null>(null)
  const [aberto, setAberto] = useState(false)
  const [erro, setErro] = useState('')
  const [busca, setBusca] = useState('')
  const [filtro,setFiltro]=useState('')
  const [carregando, setCarregando] = useState(false)

  const carregar = useCallback(async () => {
    const [resultadoProfissionais, resultadoServicos] = await Promise.all([
      api<{ dados: Profissional[] }>('profissionais?limite=100'),
      api<{ dados: Servico[] }>('servicos?limite=100'),
    ])
    setProfissionais(resultadoProfissionais.dados)
    setServicos(resultadoServicos.dados)
  }, [])
  useEffect(() => { carregar().catch((falha) => setErro(falha.message)) }, [carregar])

  function novo() { setFormulario(vazio); setEdicaoId(null); setAberto(true); setErro('') }
  function editar(registro: Registro) {
    if (tipo === 'profissionais') {
      const valor = registro as Profissional
      setFormulario({
        ...vazio, nome: valor.nome, especialidade: valor.especialidade,
        crefito: valor.crefito ?? '', telefone: valor.telefone ?? '', email: valor.email ?? '',
        corAgenda: valor.corAgenda ?? '#2b668f',
        vinculos: valor.servicos.map((v) => v.servicoId),
        expedientes: valor.expedientes.map(({ diaSemana, inicioMinuto, fimMinuto }) => ({ diaSemana, inicioMinuto, fimMinuto })),
      })
    } else {
      const valor = registro as Servico
      setFormulario({
        ...vazio, nome: valor.nome, categoria: valor.categoria ?? '', descricao: valor.descricao ?? '',
        duracaoMinutos: String(valor.duracaoMinutos), valorCentavos: String(valor.valorCentavos/100), custoDiretoCentavos:valor.custoDiretoCentavos==null?'':String(valor.custoDiretoCentavos/100),
        capacidade: String(valor.capacidade),
        vinculos: valor.profissionais.map((v) => v.profissionalId),
      })
    }
    setEdicaoId(registro.id); setAberto(true); setErro('')
  }
  function campo(chave: keyof Formulario, rotulo: string, tipoCampo = 'text') {
    return <label className="flex flex-col gap-1 text-sm ux-texto">{rotulo}<input
      className="rounded-lg border ux-borda px-3 py-2 ux-texto"
      type={tipoCampo} value={String(formulario[chave])}
      onChange={(evento) => setFormulario((atual) => ({ ...atual, [chave]: evento.target.value }))}
      required={chave === 'nome' || chave === 'especialidade'}
    /></label>
  }
  function alternarVinculo(id: string) {
    setFormulario((atual) => ({
      ...atual,
      vinculos: atual.vinculos.includes(id) ? atual.vinculos.filter((item) => item !== id) : [...atual.vinculos, id],
    }))
  }
  function aplicarAlmoco(){
    if(!formulario.expedientes.length)return
    if(!window.confirm('Dividir os horários semanais existentes para reservar 12h–13h, de segunda a sexta? Atendimentos já agendados não serão cancelados.'))return
    setFormulario(f=>({...f,expedientes:f.expedientes.flatMap(e=>{
      if(e.diaSemana<1||e.diaSemana>5||e.fimMinuto<=720||e.inicioMinuto>=780)return [e]
      return [
        ...(e.inicioMinuto<720?[{...e,fimMinuto:720}]:[]),
        ...(e.fimMinuto>780?[{...e,inicioMinuto:780}]:[])
      ]
    })}))
  }
  function mudarExpediente(indice: number, chave: 'diaSemana' | 'inicioMinuto' | 'fimMinuto', valor: number) {
    setFormulario((atual) => ({
      ...atual,
      expedientes: atual.expedientes.map((item, posicao) => posicao === indice ? { ...item, [chave]: valor } : item),
    }))
  }
  async function salvar(evento: FormEvent) {
    evento.preventDefault(); setCarregando(true); setErro('')
    const dados = tipo === 'profissionais' ? {
      nome: formulario.nome.trim(), especialidade: formulario.especialidade.trim(),
      crefito: formulario.crefito.trim() || (edicaoId ? null : undefined),
      telefone: formulario.telefone.trim() || (edicaoId ? null : undefined),
      email: formulario.email.trim() || (edicaoId ? null : undefined),
      corAgenda: formulario.corAgenda,
      servicosIds: formulario.vinculos,
      expedientes: formulario.expedientes,
    } : {
      nome: formulario.nome.trim(),
      categoria: formulario.categoria.trim() || (edicaoId ? null : undefined),
      descricao: formulario.descricao.trim() || (edicaoId ? null : undefined),
      duracaoMinutos: Number(formulario.duracaoMinutos),
      valorCentavos: Math.round(Number(formulario.valorCentavos)*100),
      custoDiretoCentavos:formulario.custoDiretoCentavos.trim()===''?null:Math.round(Number(formulario.custoDiretoCentavos)*100),
      capacidade: Number(formulario.capacidade),
      profissionaisIds: formulario.vinculos,
    }
    try {
      await api(edicaoId ? `${tipo}/${edicaoId}` : tipo, {
        method: edicaoId ? 'PATCH' : 'POST', body: JSON.stringify(dados),
      })
      setAberto(false); await carregar()
    } catch (falha) { setErro(falha instanceof Error ? falha.message : 'Falha ao salvar') }
    finally { setCarregando(false) }
  }
  async function alternarAtivo(registro: Registro) {
    if(!window.confirm(registro.ativo?'Inativar este cadastro?':'Reativar este cadastro?'))return
    setErro('')
    try {
      await api(`${tipo}/${registro.id}`, { method: 'PATCH', body: JSON.stringify({ ativo: !registro.ativo }) })
      await carregar()
    } catch (falha) { setErro(falha instanceof Error ? falha.message : 'Falha ao atualizar') }
  }

  const itens = (tipo === 'profissionais' ? profissionais : servicos).filter(item=>item.nome.toLocaleLowerCase('pt-BR').includes(busca.toLocaleLowerCase('pt-BR'))&&(!filtro||(filtro==='Ativo'?item.ativo:!item.ativo)))
  const profissional=tipo==='profissionais'
  const campos:FieldDef[]=[{key:'nome',label:profissional?'Nome do fisioterapeuta':'Nome do serviço / procedimento',required:true,wide:true},...(profissional?[
    {key:'especialidade',label:'Área de atuação',required:true},{key:'crefito',label:'Registro CREFITO'},{key:'telefone',label:'Telefone',type:'tel' as const},{key:'email',label:'E-mail',type:'email' as const},{key:'corAgenda',label:'Cor no calendário',type:'select' as const,options:[{label:'Azul clínico',value:'#2b668f'},{label:'Verde petróleo',value:'#3c897d'},{label:'Areia',value:'#b88652'},{label:'Azul profundo',value:'#334b7b'}]},
  ]:[
    {key:'categoria',label:'Categoria'},{key:'duracaoMinutos',label:'Duração (minutos)',type:'number' as const,min:10,max:480,required:true},{key:'valorCentavos',label:'Valor (R$)',type:'number' as const,min:0,required:true},{key:'custoDiretoCentavos',label:'Custo direto estimado (R$)',type:'number' as const,min:0},{key:'capacidade',label:'Capacidade simultânea',type:'number' as const,min:1,max:100,required:true},{key:'descricao',label:'Ficha técnica / descrição',type:'textarea' as const,wide:true},
  ]),{key:'vinculos',label:profissional?'Serviços habilitados':'Fisioterapeutas habilitados',type:'multiselect',wide:true,options:(profissional?servicos:profissionais).filter(x=>x.ativo||formulario.vinculos.includes(x.id)).map(x=>({label:x.nome,value:x.id}))}]
  const acoes=(r:Registro)=><><PillButton title="Editar" onClick={()=>editar(r)}><Edit3 size={17}/></PillButton><PillButton title={r.ativo?'Inativar':'Reativar'} variant={r.ativo?'danger':'success'} onClick={()=>alternarAtivo(r)}><Archive size={17}/></PillButton></>
  return <>
    <SectionHeader eyebrow={profissional?'EQUIPE':'CATÁLOGO'} title={profissional?'Fisioterapeutas':'Serviços e procedimentos'} description={profissional?'Organize a equipe, especialidades, registros profissionais e disponibilidade.':'Defina procedimentos, preços, duração e profissionais habilitados.'} actions={<button className="m-btn primary" onClick={novo}><Plus size={17}/> Adicionar {profissional?'fisioterapeuta':'serviço'}</button>}/>
    <section className="m-card"><div className="m-module-intro"><div><h2>{profissional?'Equipe clínica':'Serviços oferecidos'}</h2><p>{itens.length} registros carregados</p></div></div><SearchFilter search={busca} setSearch={setBusca} filter={filtro} setFilter={setFiltro} options={[{label:'Todos os status',value:''},{label:'Ativos',value:'Ativo'},{label:'Inativos',value:'Inativo'}]}/>
      {erro&&!aberto&&<ErrorNote message={erro}/>}
      {profissional?<Table<Profissional> rows={itens as Profissional[]} columns={[
        {label:'Fisioterapeuta',cell:p=><div className="m-name-cell"><span className="m-avatar">{p.nome.split(' ').slice(0,2).map(v=>v[0]).join('').toUpperCase()}</span><span><strong>{p.nome}</strong><small>{p.email}</small></span></div>},
        {label:'CREFITO',cell:p=>p.crefito||'—'},{label:'Área de atuação',cell:p=>p.especialidade},{label:'Disponibilidade',cell:p=><Disponibilidade turnos={p.expedientes}/>},{label:'Status',cell:p=><Badge tone={p.ativo?'green':'red'}>{p.ativo?'Ativo':'Inativo'}</Badge>}
      ]} actions={acoes}/>:<Table<Servico> rows={itens as Servico[]} columns={[
        {label:'Procedimento',cell:p=><div className="m-two-line"><strong>{p.nome}</strong><small>{p.descricao||'Sem descrição'}</small></div>},{label:'Categoria',cell:p=><Badge tone="blue">{p.categoria||'—'}</Badge>},{label:'Duração',cell:p=>p.duracaoMinutos+' min'},{label:'Valor',cell:p=>money(p.valorCentavos)},{label:'Habilitados',cell:p=>p.profissionais.length+' profissional(is)'},{label:'Capacidade',cell:p=>p.capacidade},{label:'Status',cell:p=><Badge tone={p.ativo?'green':'red'}>{p.ativo?'Ativo':'Inativo'}</Badge>}
      ]} actions={acoes}/>}
    </section>
    {aberto&&<Dialog title={(edicaoId?'Editar ':'Novo ')+(profissional?'fisioterapeuta':'serviço')} wide onClose={()=>setAberto(false)} footer={<><button className="m-btn secondary" onClick={()=>setAberto(false)}>Cancelar</button><button type="submit" form="form-cadastro" className="m-btn primary" disabled={carregando}>Salvar alterações</button></>}>
      <form id="form-cadastro" onSubmit={salvar}><Inputs fields={campos} form={formulario} onChange={(k,v)=>setFormulario(f=>({...f,[k]:v}))}/>
      {profissional&&<fieldset className="m-semana">
        <legend>Expediente semanal</legend>
        <div className="m-semana-topo">
          <p>Os intervalos entre turnos ficam livres de agendamentos.</p>
          <button type="button" className="m-btn secondary m-fin-small" disabled={!formulario.expedientes.length} onClick={aplicarAlmoco}>Reservar almoço · 12h–13h (seg–sex)</button>
        </div>
        {[1,2,3,4,5,6,0].map(diaSemana=>{
          const turnos=formulario.expedientes.map((e,i)=>({...e,i})).filter(e=>e.diaSemana===diaSemana)
          const fim=Math.max(0,...turnos.map(e=>e.fimMinuto))
          const inicioMinuto=!turnos.length?480:fim===720?780:fim
          const fimMinuto=inicioMinuto<720?720:Math.min(1439,Math.max(1080,inicioMinuto+60))
          return <div className="m-dia-turnos" key={diaSemana}>
            <strong>{dias[diaSemana]}</strong>
            <div className="m-turnos">
              {!turnos.length&&<span>Sem expediente</span>}
              {turnos.map((e,n)=><div key={e.i} className="m-turno">
                <input aria-label={dias[diaSemana]+' início do turno '+(n+1)} type="time" required value={horario(e.inicioMinuto)} onChange={v=>mudarExpediente(e.i,'inicioMinuto',minutos(v.target.value))}/>
                <span>às</span>
                <input aria-label={dias[diaSemana]+' fim do turno '+(n+1)} type="time" required value={horario(e.fimMinuto)} onChange={v=>mudarExpediente(e.i,'fimMinuto',minutos(v.target.value))}/>
                <button type="button" title={'Remover turno '+(n+1)+' de '+dias[diaSemana]} onClick={()=>setFormulario(f=>({...f,expedientes:f.expedientes.filter((_,i)=>i!==e.i)}))}><X size={16}/></button>
              </div>)}
            </div>
            <button type="button" aria-label={'Adicionar turno de '+dias[diaSemana]} disabled={inicioMinuto>=fimMinuto} onClick={()=>setFormulario(f=>({...f,expedientes:[...f.expedientes,{diaSemana,inicioMinuto,fimMinuto}]}))}><Plus size={15}/> Turno</button>
          </div>
        })}
      </fieldset>}
      {erro&&<ErrorNote message={erro}/>}</form>
    </Dialog>}
  </>
}
