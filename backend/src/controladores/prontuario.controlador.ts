import { criarControlador } from './adaptador.controlador.js'
import * as servico from '../servicos/prontuario.servico.js'

export const listarContas = criarControlador(servico.listarContas)
export const criarConta = criarControlador(servico.criarConta)
export const associarConta = criarControlador(servico.associarConta)
export const listarVinculos = criarControlador(servico.listarVinculos)
export const salvarVinculo = criarControlador(servico.salvarVinculo)
export const listarPacientesClinicos = criarControlador(servico.listarPacientesClinicos)
export const consultarProntuario = criarControlador(servico.consultarProntuario)
export const criarEntrada = criarControlador(servico.criarEntrada)
export const atualizarEntrada = criarControlador(servico.atualizarEntrada)

import { ResultadoOperacao } from '../tipos/operacao.js'
import { gerarProntuarioPdf } from '../utilitarios/prontuario-pdf.js'
import type { RequisicaoAutenticada } from '../tipos/requisicao.js'
import type { FastifyReply } from 'fastify'

export async function baixarProntuarioPdf(req: RequisicaoAutenticada, res: FastifyReply) {
  res.header('Cache-Control', 'private, no-store')
  const resposta = await servico.consultarProntuario({ corpo: req.body, consulta: req.query, parametros: req.params, identidade: req.identidade }, true)
  if (resposta instanceof ResultadoOperacao) return res.code(resposta.status).send(resposta.corpo)
  const pdf = await gerarProntuarioPdf(resposta.dados)
  res.header('Content-Type', 'application/pdf')
  res.header('Content-Disposition', 'attachment; filename="relatorio-evolucao-clinica.pdf"')
  res.header('X-Content-Type-Options', 'nosniff')
  return res.send(Buffer.from(pdf))
}

export const listarAnexos=criarControlador(servico.listarAnexos)
export const criarAnexo=criarControlador(servico.criarAnexo)
export const baixarAnexo=criarControlador(servico.baixarAnexo)

export const listarAcessosServicos=criarControlador(servico.listarAcessosServicos)
export const salvarAcessosServicos=criarControlador(servico.salvarAcessosServicos)
