import { describe, expect, it } from 'vitest'
import { PDFDocument } from 'pdf-lib'
import { gerarRelatorioFinanceiroPdf } from '../src/utilitarios/relatorio-pdf.js'

describe('relatório financeiro em PDF', () => {
  it('gera arquivo válido com modelo de uma página e dados do período', async () => {
    const arquivo = await gerarRelatorioFinanceiroPdf({
      inicio: '2026-12-01', fim: '2026-12-31', recebimentosCentavos: 12000,
      estornosCentavos: 1000, taxasCentavos: 300, despesasCentavos: 2000,
      estornosDespesasCentavos: 0, repassesCentavos: 1000,
      saldoCentavos: 7700, aReceberCentavos: 5000,
    })
    expect(Buffer.from(arquivo.subarray(0, 5)).toString()).toBe('%PDF-')
    expect((await PDFDocument.load(arquivo)).getPageCount()).toBe(1)
  })
})
