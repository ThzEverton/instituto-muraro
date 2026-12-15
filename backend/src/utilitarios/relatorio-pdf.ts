import { PDFDocument, StandardFonts, rgb, type PDFPage, type PDFFont, type RGB } from 'pdf-lib'

type Relatorio = { inicio: string; fim: string; recebimentosCentavos: number; estornosCentavos: number; taxasCentavos: number; despesasCentavos: number; estornosDespesasCentavos: number; repassesCentavos: number; saldoCentavos: number; aReceberCentavos: number; aPagarCentavos?: number }

export const cor = {
  marinho: rgb(0.075, 0.16, 0.27),
  azul: rgb(0.13, 0.28, 0.43),
  verde: rgb(0.10, 0.43, 0.38),
  verdeClaro: rgb(0.90, 0.96, 0.94),
  fundo: rgb(0.96, 0.975, 0.98),
  linha: rgb(0.85, 0.89, 0.92),
  texto: rgb(0.17, 0.24, 0.32),
  secundario: rgb(0.42, 0.49, 0.56),
  branco: rgb(1, 1, 1),
}

function escrever(pagina: PDFPage, texto: string, x: number, y: number, tamanho: number, fonte: PDFFont, tinta: RGB, alinhar: 'esquerda' | 'direita' = 'esquerda') {
  pagina.drawText(texto, { x: alinhar === 'direita' ? x - fonte.widthOfTextAtSize(texto, tamanho) : x, y, size: tamanho, font: fonte, color: tinta })
}

export function cabecalhoRelatorio(pagina: PDFPage, regular: PDFFont, negrito: PDFFont, titulo: string, subtitulo: string, etiqueta = '') {
  pagina.drawRectangle({ x: 0, y: 674, width: 595, height: 168, color: cor.marinho })
  pagina.drawRectangle({ x: 48, y: 771, width: 38, height: 38, color: cor.verde })
  escrever(pagina, 'IM', 55, 782, 18, negrito, cor.branco)
  escrever(pagina, 'INSTITUTO MURARO', 100, 793, 12, negrito, cor.branco)
  escrever(pagina, 'GESTÃO EM FISIOTERAPIA', 100, 777, 8, regular, rgb(0.70, 0.80, 0.87))
  escrever(pagina, titulo, 48, 733, 20, negrito, cor.branco)
  escrever(pagina, subtitulo, 48, 704, 11, regular, rgb(0.78, 0.87, 0.91))
  if (etiqueta) escrever(pagina, etiqueta, 547, 704, 9, regular, rgb(0.78, 0.87, 0.91), 'direita')
}

export async function gerarRelatorioFinanceiroPdf(dados: Relatorio): Promise<Uint8Array> {
  const pdf = await PDFDocument.create()
  pdf.setTitle(`Relatório financeiro — ${dados.inicio} a ${dados.fim}`)
  pdf.setAuthor('Instituto Muraro')
  pdf.setSubject('Resumo financeiro operacional por período')
  const pagina = pdf.addPage([595, 842])
  const regular = await pdf.embedFont(StandardFonts.Helvetica)
  const negrito = await pdf.embedFont(StandardFonts.HelveticaBold)
  const moeda = (centavos: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format((centavos === 0 ? 0 : centavos) / 100)
  const data = (valor: string) => `${valor.slice(8, 10)}/${valor.slice(5, 7)}/${valor.slice(0, 4)}`
  const largura = 499
  const direita = 547

  // Identidade e período.
  cabecalhoRelatorio(pagina, regular, negrito, 'RELATÓRIO FINANCEIRO', `${data(dados.inicio)}  -  ${data(dados.fim)}`, '01 / 01')

  // Leitura imediata dos dois números principais.
  escrever(pagina, 'VISÃO DO PERÍODO', 48, 642, 9, negrito, cor.secundario)
  pagina.drawRectangle({ x: 48, y: 527, width: 303, height: 96, color: cor.verdeClaro })
  pagina.drawRectangle({ x: 48, y: 527, width: 5, height: 96, color: cor.verde })
  escrever(pagina, 'SALDO DO PERÍODO', 68, 595, 10, negrito, cor.verde)
  escrever(pagina, moeda(dados.saldoCentavos), 68, 552, 28, negrito, cor.marinho)
  pagina.drawRectangle({ x: 363, y: 527, width: 184, height: 96, color: cor.fundo })
  escrever(pagina, 'A RECEBER', 380, 595, 10, negrito, cor.secundario)
  escrever(pagina, moeda(dados.aReceberCentavos), 380, 557, 19, negrito, cor.azul)
  escrever(pagina, 'Vencimentos no período', 380, 540, 8, regular, cor.secundario)

  // Composição compacta, em ordem de cálculo do saldo.
  if(dados.aPagarCentavos!==undefined) escrever(pagina, 'A pagar no período: '+moeda(dados.aPagarCentavos), 48, 507, 9, negrito, cor.azul)
  escrever(pagina, 'COMPOSIÇÃO DO CAIXA', 48, 485, 10, negrito, cor.marinho)
  escrever(pagina, 'VALOR', direita, 485, 9, negrito, cor.secundario, 'direita')
  pagina.drawLine({ start: { x: 48, y: 472 }, end: { x: direita, y: 472 }, thickness: 1, color: cor.linha })
  const linhas: [string, number][] = [
    ['Recebimentos brutos', dados.recebimentosCentavos],
    ['Estornos de recebimentos', -dados.estornosCentavos],
    ['Taxas de pagamento', -dados.taxasCentavos],
    ['Despesas', -dados.despesasCentavos],
    ['Estornos de despesas', dados.estornosDespesasCentavos],
    ['Repasses de comissões', -dados.repassesCentavos],
  ]
  linhas.forEach(([rotulo, valor], indice) => {
    const y = 445 - indice * 39
    escrever(pagina, rotulo, 48, y, 10.5, regular, cor.texto)
    escrever(pagina, moeda(valor), direita, y, 10.5, negrito, valor < 0 ? cor.secundario : cor.azul, 'direita')
    pagina.drawLine({ start: { x: 48, y: y - 12 }, end: { x: direita, y: y - 12 }, thickness: 0.6, color: cor.linha })
  })
  pagina.drawRectangle({ x: 48, y: 145, width: largura, height: 55, color: cor.marinho })
  escrever(pagina, 'SALDO DO PERÍODO', 64, 166, 11, negrito, cor.branco)
  escrever(pagina, moeda(dados.saldoCentavos), 530, 164, 16, negrito, cor.branco, 'direita')

  // Critério e emissão separados dos valores.
  escrever(pagina, 'CRITÉRIO DO RELATÓRIO', 48, 112, 8, negrito, cor.secundario)
  escrever(pagina, 'Caixa por data de movimentação. A receber pelo saldo atual das cobranças', 48, 96, 8, regular, cor.secundario)
  escrever(pagina, 'com vencimento no período. Resumo operacional em reais.', 48, 84, 8, regular, cor.secundario)
  pagina.drawLine({ start: { x: 48, y: 62 }, end: { x: direita, y: 62 }, thickness: 0.7, color: cor.linha })
  const emissao = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo' }).format(new Date())
  escrever(pagina, `Emitido em ${emissao}`, 48, 45, 8, regular, cor.secundario)
  escrever(pagina, 'INSTITUTO MURARO  •  RELATÓRIO FINANCEIRO', direita, 45, 8, regular, cor.secundario, 'direita')
  return pdf.save()
}
