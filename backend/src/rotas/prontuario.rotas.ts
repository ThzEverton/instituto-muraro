import type { FastifyInstance } from 'fastify'
import { exigirPerfis } from '../middlewares/autenticacao.middleware.js'
import * as controlador from '../controladores/prontuario.controlador.js'

const administrador = exigirPerfis(['ADMINISTRADOR'])
const clinico = exigirPerfis(['FISIOTERAPEUTA'])
const consultaClinica = exigirPerfis(['ADMINISTRADOR', 'FISIOTERAPEUTA'])

export async function registrarRotasProntuario(app: FastifyInstance) {
  app.get('/api/v1/clinica/contas', { preHandler: administrador }, controlador.listarContas)
  app.post('/api/v1/clinica/contas', { preHandler: administrador }, controlador.criarConta)
  app.post('/api/v1/clinica/associacoes', { preHandler: administrador }, controlador.associarConta)
  app.get('/api/v1/clinica/acessos-servicos',{preHandler:administrador},controlador.listarAcessosServicos)
  app.post('/api/v1/clinica/acessos-servicos',{preHandler:administrador},controlador.salvarAcessosServicos)
  app.get('/api/v1/clinica/vinculos', { preHandler: administrador }, controlador.listarVinculos)
  app.post('/api/v1/clinica/vinculos', { preHandler: administrador }, controlador.salvarVinculo)
  app.get('/api/v1/clinica/pacientes', { preHandler: consultaClinica }, controlador.listarPacientesClinicos)
  app.get('/api/v1/clinica/pacientes/:id/prontuario', { preHandler: consultaClinica }, controlador.consultarProntuario)
  app.get('/api/v1/clinica/pacientes/:id/prontuario/pdf', { preHandler: consultaClinica }, controlador.baixarProntuarioPdf)
  app.get('/api/v1/clinica/pacientes/:id/anexos', {preHandler:consultaClinica},controlador.listarAnexos)
  app.post('/api/v1/clinica/pacientes/:id/anexos', {preHandler:clinico,bodyLimit:7100000},controlador.criarAnexo)
  app.get('/api/v1/clinica/pacientes/:id/anexos/:anexoId', {preHandler:consultaClinica},controlador.baixarAnexo)
  app.post('/api/v1/clinica/pacientes/:id/prontuario', { preHandler: clinico }, controlador.criarEntrada)
  app.patch('/api/v1/clinica/pacientes/:id/prontuario/:entradaId', { preHandler: clinico }, controlador.atualizarEntrada)
}
