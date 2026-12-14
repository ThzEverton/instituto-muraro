import { criarControlador } from './adaptador.controlador.js'
import * as servico from '../servicos/financeiro.servico.js'
import { ResultadoOperacao } from '../tipos/operacao.js'
import { gerarRelatorioFinanceiroPdf } from '../utilitarios/relatorio-pdf.js'
import type { RequisicaoAutenticada } from '../tipos/requisicao.js'
import type { FastifyReply } from 'fastify'

export async function baixarRelatorioPdf(req: RequisicaoAutenticada, res: FastifyReply) {
  res.header('Cache-Control', 'no-store')
  const resposta = await servico.consultarRelatorio({ corpo: req.body, consulta: req.query, parametros: req.params, identidade: req.identidade })
  if (resposta instanceof ResultadoOperacao) return res.code(resposta.status).send(resposta.corpo)
  const pdf = await gerarRelatorioFinanceiroPdf(resposta.dados)
  res.header('Content-Type', 'application/pdf')
  res.header('Content-Disposition', `attachment; filename="relatorio-financeiro-${resposta.dados.inicio}-a-${resposta.dados.fim}.pdf"`)
  return res.send(Buffer.from(pdf))
}

export const listarParcerias = criarControlador(servico.listarParcerias)
export const criarParceria = criarControlador(servico.criarParceria)
export const atualizarParceria = criarControlador(servico.atualizarParceria)
export const listarTaxas = criarControlador(servico.listarTaxas)
export const criarTaxa = criarControlador(servico.criarTaxa)
export const listarPlanos = criarControlador(servico.listarPlanos)
export const criarPlano = criarControlador(servico.criarPlano)
export const atualizarPlano = criarControlador(servico.atualizarPlano)
export const listarContratos = criarControlador(servico.listarContratos)
export const criarContrato = criarControlador(servico.criarContrato)
export const registrarConsumo = criarControlador(servico.registrarConsumo)
export const listarCobrancas = criarControlador(servico.listarCobrancas)
export const criarCobranca = criarControlador(servico.criarCobranca)
export const cancelarCobranca = criarControlador(servico.cancelarCobranca)
export const registrarRecebimento = criarControlador(servico.registrarRecebimento)
export const estornarRecebimento = criarControlador(servico.estornarRecebimento)
export const listarDespesas = criarControlador(servico.listarDespesas)
export const criarDespesa = criarControlador(servico.criarDespesa)
export const estornarDespesa = criarControlador(servico.estornarDespesa)
export const listarComissoes = criarControlador(servico.listarComissoes)
export const registrarComissao = criarControlador(servico.registrarComissao)
export const pagarComissao = criarControlador(servico.pagarComissao)
export const consultarRelatorio = criarControlador(servico.consultarRelatorio)
export const consultarConfiguracao = criarControlador(servico.consultarConfiguracao)
export const salvarConfiguracao = criarControlador(servico.salvarConfiguracao)

export const pagarDespesa=criarControlador(servico.pagarDespesa)
export const anexarNotaDespesa=criarControlador(servico.anexarNotaDespesa)
export const baixarNotaDespesa=criarControlador(servico.baixarNotaDespesa)
export const configurarRenovacao=criarControlador(servico.configurarRenovacao)
export const executarRenovacoes=criarControlador(servico.executarRenovacoes)
