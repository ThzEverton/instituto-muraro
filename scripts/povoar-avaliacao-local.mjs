/** Dados inteiramente fictícios para avaliação local. Nunca executar em produção. */
import { randomUUID } from 'node:crypto'

const base = process.env.MURARO_API_AVALIACAO ?? 'http://127.0.0.1:3333/api/v1'
if (base !== 'http://127.0.0.1:3333/api/v1' || process.env.NODE_ENV === 'production' || process.env.MURARO_BANCO_AVALIACAO !== '127.0.0.1:5433/instituto_muraro_teste') {
  throw new Error('Povoamento permitido somente no banco isolado de avaliação local na porta 5433.')
}
if (!process.env.MURARO_EMAIL_AVALIACAO || !process.env.MURARO_SENHA_AVALIACAO) throw new Error('Informe as credenciais locais de avaliação.')

let token = ''
async function api(rota, metodo = 'GET', corpo) {
  const resposta = await fetch(`${base}/${rota}`, {
    method: metodo,
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(corpo ? { 'Content-Type': 'application/json' } : {}) },
    ...(corpo ? { body: JSON.stringify(corpo) } : {}),
  })
  const json = await resposta.json()
  if (!resposta.ok) throw new Error(`${metodo} ${rota}: ${resposta.status} ${json.erro ?? ''}`)
  return json.dados
}

const sessao = await api('autenticacao/entrar', 'POST', { email: process.env.MURARO_EMAIL_AVALIACAO, senha: process.env.MURARO_SENHA_AVALIACAO })
token = sessao.token
const nomesPacientes = ['Ana Exemplo', 'Bruna Exemplo', 'Carla Exemplo', 'Daniela Exemplo', 'Eduarda Exemplo', 'Fernanda Exemplo', 'Gabriela Exemplo', 'Helena Exemplo', 'Isabela Exemplo', 'Juliana Exemplo', 'Larissa Exemplo', 'Mariana Exemplo']
const pacientesExistentes = (await api('pacientes?limite=100')).map(p => [p.nomeCompleto, p])
const pacientesPorNome = new Map(pacientesExistentes)
for (const [indice, nomeCompleto] of nomesPacientes.entries()) {
  if (!pacientesPorNome.has(nomeCompleto)) {
    const telefone = `1199000${String(1000 + indice)}`
    const paciente = await api('pacientes', 'POST', { nomeCompleto, telefone, whatsapp: telefone, email: `paciente${indice + 1}@example.test`, observacoesAdministrativas: 'Cadastro fictício para avaliação do sistema.' })
    pacientesPorNome.set(nomeCompleto, paciente)
  }
}

const nomesProfissionais = ['Fisioterapeuta Sintetica', 'Marina Exemplo', 'Paula Exemplo']
const profissionaisPorNome = new Map((await api('profissionais?limite=100')).map(p => [p.nome, p]))
for (const nome of nomesProfissionais) {
  if (!profissionaisPorNome.has(nome)) {
    const expedientes = [1, 2, 3, 4, 5].map(diaSemana => ({ diaSemana, inicioMinuto: 480, fimMinuto: 1080 }))
    const profissional = await api('profissionais', 'POST', { nome, especialidade: 'Fisioterapia', expedientes })
    profissionaisPorNome.set(nome, profissional)
  }
}

const servicosDesejados = [
  ['Avaliacao sintetica', 60, 10000],
  ['Fisioterapia pelvica - exemplo', 50, 15000],
  ['Pilates terapeutico - exemplo', 50, 12000],
  ['Reavaliacao - exemplo', 40, 9000],
]
const servicosPorNome = new Map((await api('servicos?limite=100')).map(s => [s.nome, s]))
for (const [nome, duracaoMinutos, valorCentavos] of servicosDesejados) {
  if (!servicosPorNome.has(nome)) {
    const servico = await api('servicos', 'POST', { nome, duracaoMinutos, valorCentavos, capacidade: 1, profissionaisIds: [...profissionaisPorNome.values()].map(p => p.id) })
    servicosPorNome.set(nome, servico)
  }
}

const profissionais = [...profissionaisPorNome.values()].filter(p => nomesProfissionais.includes(p.nome))
const pacientes = nomesPacientes.map(nome => pacientesPorNome.get(nome))
const servicos = servicosDesejados.map(([nome]) => servicosPorNome.get(nome))
const agora = new Date()
const diaLocal = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(agora)
const segunda = new Date(`${diaLocal}T12:00:00Z`)
const diaSemana = Number(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', weekday: 'short' }).format(segunda).replace(/^(Sun|Mon|Tue|Wed|Thu|Fri|Sat)$/, (_, dia) => String(['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(dia))))
segunda.setUTCDate(segunda.getUTCDate() - ((diaSemana + 6) % 7))
const data = deslocamento => { const d = new Date(segunda); d.setUTCDate(d.getUTCDate() + deslocamento); return d.toISOString().slice(0, 10) }
const inicioPeriodo = `${data(0)}T00:00:00-03:00`
const fimPeriodo = `${data(12)}T23:59:59-03:00`
const existentes = await api(`agendamentos?inicioEm=${encodeURIComponent(inicioPeriodo)}&fimEm=${encodeURIComponent(fimPeriodo)}`)
let agendamentosCriados = 0
for (let i = 0; i < 18; i++) {
  const dia = data(i % 5)
  const hora = 9 + Math.floor(i / 5) * 2
  const profissional = profissionais[i % profissionais.length]
  const servico = servicos[1 + (i % (servicos.length - 1))]
  const inicioEm = `${dia}T${String(hora).padStart(2, '0')}:00:00-03:00`
  const fimEm = new Date(Date.parse(inicioEm) + servico.duracaoMinutos * 60000).toISOString()
  if (existentes.some(a => a.inicioEm === new Date(inicioEm).toISOString() && a.profissionalId === profissional.id)) continue
  const agendamento = await api('agendamentos', 'POST', { pacienteId: pacientes[i % pacientes.length].id, profissionalId: profissional.id, servicoId: servico.id, inicioEm, fimEm })
  agendamentosCriados++
  if (i < 5) await api(`agendamentos/${agendamento.id}`, 'PATCH', { situacao: 'CONFIRMADO' })
}

await api('configuracao', 'PATCH', { nome: 'Instituto Muraro — demonstração local', telefone: null, email: null, endereco: null })
const parcerias = await api('financeiro/parcerias')
if (!parcerias.some(p => p.nome === 'Parceria Exemplo')) await api('financeiro/parcerias', 'POST', { nome: 'Parceria Exemplo', descontoPontosBase: 1000 })
const taxas = await api('financeiro/taxas')
if (!taxas.some(t => t.formaPagamento === 'CREDITO' && t.parcelas === 3)) await api('financeiro/taxas', 'POST', { formaPagamento: 'CREDITO', parcelas: 3, pontosBase: 350 })
const planos = await api('financeiro/planos')
let plano = planos.find(p => p.nome === 'Pacote de 5 sessões — exemplo')
if (!plano) plano = await api('financeiro/planos', 'POST', { nome: 'Pacote de 5 sessões — exemplo', servicoId: servicos[1].id, modalidade: 'PACOTE', sessoes: 5, valorCentavos: 65000, validadeDias: 90 })
let mensalidade = planos.find(p => p.nome === 'Mensalidade Pilates — exemplo')
if (!mensalidade) mensalidade = await api('financeiro/planos', 'POST', { nome: 'Mensalidade Pilates — exemplo', servicoId: servicos[2].id, modalidade: 'MENSALIDADE', sessoes: 8, valorCentavos: 80000, validadeDias: 30 })

const contratos = await api('financeiro/contratos?pagina=1')
let contratosCriados = 0
for (const [i, p] of pacientes.slice(0, 3).entries()) {
  if (contratos.some(c => c.pacienteId === p.id)) continue
  await api('financeiro/contratos', 'POST', { chaveOperacao: randomUUID(), pacienteId: p.id, planoId: i === 2 ? mensalidade.id : plano.id, inicioEm: data(0), primeiroVencimento: data(0), quantidadeParcelas: i === 1 ? 2 : 1 })
  contratosCriados++
}
const cobrancas = await api('financeiro/cobrancas?pagina=1')
for (const [i, p] of pacientes.slice(3, 7).entries()) {
  if (cobrancas.some(c => c.pacienteId === p.id)) continue
  const cobranca = await api('financeiro/cobrancas', 'POST', { chaveOperacao: randomUUID(), pacienteId: p.id, descricao: 'Atendimento de exemplo', valorCentavos: 9000 + i * 2000, vencimentoEm: data(i % 5) })
  if (i < 2) await api(`financeiro/cobrancas/${cobranca.id}/recebimentos`, 'POST', { chaveOperacao: randomUUID(), valorCentavos: 9000 + i * 2000, formaPagamento: 'PIX', parcelas: 1 })
}
const despesas = await api(`financeiro/despesas?inicio=${data(0)}&fim=${data(12)}`)
if (!despesas.some(d => d.descricao === 'Materiais de exemplo')) await api('financeiro/despesas', 'POST', { chaveOperacao: randomUUID(), descricao: 'Materiais de exemplo', categoria: 'Material', valorCentavos: 2500, ocorridaEm: data(0) })

console.log(JSON.stringify({ pacientes: pacientes.length, profissionais: profissionais.length, servicos: servicos.length, agendamentosCriados, contratosCriados, demonstracao: true }))

if (process.env.MURARO_SENHA_FISIO_AVALIACAO) {
  const emailClinico = 'fisio.avaliacao@exemplo.test'
  const contas = await api('clinica/contas')
  const profissionalClinico = profissionais[0]
  if (!contas.some(c => c.email === emailClinico)) {
    await api('clinica/contas', 'POST', { profissionalId: profissionalClinico.id, email: emailClinico, senha: process.env.MURARO_SENHA_FISIO_AVALIACAO })
  }
  for (const paciente of pacientes.slice(0, 5)) {
    await api('clinica/vinculos', 'POST', { pacienteId: paciente.id, profissionalId: profissionalClinico.id, ativo: true })
  }
  const perguntas = [
    { id: 'queixa', rotulo: 'Qual é a principal queixa?', tipo: 'TEXTO_LONGO', obrigatoria: true },
    { id: 'inicio', rotulo: 'Quando os sintomas começaram?', tipo: 'TEXTO', obrigatoria: true },
    { id: 'cirurgia', rotulo: 'Já realizou alguma cirurgia relacionada?', tipo: 'SIM_NAO', obrigatoria: true },
    { id: 'objetivo', rotulo: 'Qual é o principal objetivo com o tratamento?', tipo: 'TEXTO_LONGO', obrigatoria: true },
  ]
  const modelos = await api('formularios/modelos')
  let modelo = modelos.find(m => m.titulo === 'Pré-consulta de demonstração')
  if (!modelo) {
    const rascunho = await api('formularios/modelos', 'POST', { titulo: 'Pré-consulta de demonstração', servicoId: null, perguntas })
    modelo = await api(`formularios/modelos/${rascunho.id}/publicar`, 'POST', { revisao: rascunho.revisao })
  }
  const agenda = await api(`agendamentos?inicioEm=${encodeURIComponent(inicioPeriodo)}&fimEm=${encodeURIComponent(fimPeriodo)}`)
  let formulariosEnviados = 0
  for (const [i, paciente] of pacientes.slice(0, 3).entries()) {
    const atendimento = agenda.find(a => a.pacienteId === paciente.id)
    if (!atendimento) continue
    const links = await api(`formularios/links?agendamentoId=${atendimento.id}`)
    if (links.some(l => l.modeloId === modelo.id && l.respostas.length)) continue
    const link = await api('formularios/links', 'POST', { modeloId: modelo.id, agendamentoId: atendimento.id, validadeHoras: 48 })
    await api('formulario-publico/enviar', 'POST', {
      token: link.token,
      respostas: {
        queixa: ['Desconforto ao realizar atividades diárias. Resposta fictícia.', 'Dificuldade funcional intermitente. Resposta fictícia.', 'Busca por avaliação preventiva. Resposta fictícia.'][i],
        inicio: 'Há algumas semanas — informação fictícia.', cirurgia: false,
        objetivo: 'Entender o quadro e acompanhar a evolução. Resposta fictícia.',
      },
    })
    formulariosEnviados++
  }
  const senhaAdministrativa = token
  token = (await api('autenticacao/entrar', 'POST', { email: emailClinico, senha: process.env.MURARO_SENHA_FISIO_AVALIACAO })).token
  let registrosCriados = 0
  for (const [i, paciente] of pacientes.slice(0, 5).entries()) {
    const prontuario = await api(`clinica/pacientes/${paciente.id}/prontuario`)
    const registros = [
      ['ANAMNESE', 'Anamnese de demonstração: queixa e histórico fictícios, sem dados de pessoa real.'],
      ['AVALIACAO', 'Avaliação de demonstração: observações funcionais fictícias para visualizar o registro clínico.'],
      ['EVOLUCAO', `Evolução ${i + 1} de demonstração: atendimento simulado, orientações fictícias e acompanhamento registrado.`],
    ]
    for (const [tipo, texto] of registros) {
      if (prontuario.entradas.some(e => e.tipo === tipo && e.texto === texto)) continue
      const entrada = await api(`clinica/pacientes/${paciente.id}/prontuario`, 'POST', { tipo, texto })
      await api(`clinica/pacientes/${paciente.id}/prontuario/${entrada.id}`, 'PATCH', { tipo, texto, versao: entrada.versao, finalizar: true })
      registrosCriados++
    }
  }
  token = senhaAdministrativa
  console.log(JSON.stringify({ contaClinica: emailClinico, pacientesVinculados: 5, formulariosEnviados, registrosCriados }))
}
