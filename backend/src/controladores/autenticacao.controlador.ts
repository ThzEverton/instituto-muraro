import * as recuperacao from '../servicos/recuperacao.servico.js'
import { criarControlador } from './adaptador.controlador.js'
import * as servico from '../servicos/autenticacao.servico.js'

export const entrar = criarControlador(servico.entrar)
export const consultarSessao = criarControlador(servico.consultarSessao)
export const sair = criarControlador(servico.sair)
export const alterarSenha = criarControlador(servico.alterarSenha)

export const solicitarSenha = criarControlador(recuperacao.solicitarSenha)
export const redefinirSenha = criarControlador(recuperacao.redefinirSenha)
