import type { FastifyInstance } from 'fastify'
import { exigirPerfis } from '../middlewares/autenticacao.middleware.js'
import * as controlador from '../controladores/autenticacao.controlador.js'



export async function registrarRotasAutenticacao(aplicacao: FastifyInstance) {
  aplicacao.post('/api/v1/autenticacao/solicitar-senha', { config: { rateLimit: { max: 3, timeWindow: '1 minute' } } }, controlador.solicitarSenha)
  aplicacao.post('/api/v1/autenticacao/redefinir-senha', { config: { rateLimit: { max: 5, timeWindow: '1 minute' } } }, controlador.redefinirSenha)
  aplicacao.post('/api/v1/autenticacao/entrar', {
    config: { rateLimit: { max: 5, timeWindow: '1 minute' } },
  }, controlador.entrar)
  aplicacao.get('/api/v1/autenticacao/sessao', { preHandler: exigirPerfis(['ADMINISTRADOR', 'RECEPCAO', 'FISIOTERAPEUTA']) }, controlador.consultarSessao)
  aplicacao.post('/api/v1/autenticacao/sair', {
    preHandler: exigirPerfis(['ADMINISTRADOR', 'RECEPCAO', 'FISIOTERAPEUTA']),
  }, controlador.sair)
  aplicacao.post('/api/v1/autenticacao/alterar-senha', {
    preHandler: exigirPerfis(['ADMINISTRADOR', 'RECEPCAO', 'FISIOTERAPEUTA']),
    config: { rateLimit: { max: 5, timeWindow: '1 minute' } },
  }, controlador.alterarSenha)
}
