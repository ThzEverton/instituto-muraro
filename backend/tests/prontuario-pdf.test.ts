import { describe, expect, it } from 'vitest'
import { PDFDocument } from 'pdf-lib'
import { dadosGraficoEvolucoes, gerarProntuarioPdf, type DadosProntuarioPdf } from '../src/utilitarios/prontuario-pdf.js'

function fixture(): DadosProntuarioPdf {
  const entradas = [1,2,3,4].map((n)=>({id:'teste-'+n,autorNome:'Fisioterapeuta Exemplo',autorRegistro:'CREFITO TESTE',tipo:'EVOLUCAO',texto:'Registro fictício '+n+' — acompanhamento clínico.',situacao:n===4?'RASCUNHO':'FINALIZADO',criadaEm:new Date('2026-12-0'+n+'T15:00:00Z'),finalizadaEm:n===4?null:new Date('2026-12-0'+n+'T15:00:00Z')}))
  return {paciente:{nomeCompleto:'Paciente Fictícia',ativo:true},entradas,formularios:[{enviadaEm:'2026-12-01T14:00:00Z',respostas:{motivo:'Resposta fictícia',sim:false},link:{modelo:{titulo:'Pré-consulta',versao:1,perguntas:[{id:'motivo',rotulo:'Motivo'},{id:'sim',rotulo:'Confirmação'}]}}}]}
}
describe('PDF do prontuário',()=>{
  it('contabiliza somente evoluções finalizadas em datas distintas',()=>{
    const f=fixture()
    expect(dadosGraficoEvolucoes(f.entradas)).toEqual([{periodo:'2026-12-01',total:1},{periodo:'2026-12-02',total:1},{periodo:'2026-12-03',total:1}])
    expect(dadosGraficoEvolucoes(f.entradas.slice(0,2))).toEqual([])
    expect(dadosGraficoEvolucoes(f.entradas.map(e=>({...e,finalizadaEm:new Date('2026-12-01T15:00:00Z')})))).toEqual([])
  })
  it('gera PDF legível, pagina textos longos e suporta caracteres especiais',async()=>{
    const f=fixture()
    f.entradas[0].texto='Linha longa e caracteres clínicos: 90°; ±; α.\n'+'Registro extenso com evolução e avaliação. '.repeat(500)
    const bytes=await gerarProntuarioPdf(f)
    expect(Buffer.from(bytes.subarray(0,5)).toString()).toBe('%PDF-')
    expect((await PDFDocument.load(bytes)).getPageCount()).toBeGreaterThan(3)
  })
  it('gera relatório sem dados, sem gráfico inventado',async()=>{
    const bytes=await gerarProntuarioPdf({paciente:{nomeCompleto:'Paciente Exemplo',ativo:true},entradas:[],formularios:[]})
    expect((await PDFDocument.load(bytes)).getPageCount()).toBe(1)
  })
})
