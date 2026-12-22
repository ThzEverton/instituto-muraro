import { recuperacoes } from '../repositorios/recuperacao.repositorio.js'
import { repositorioSessaoUsuario } from '../repositorios/sessao-usuario.repositorio.js'
import { repositorioUsuario } from '../repositorios/usuario.repositorio.js'
import { repositorioRegistroAuditoria } from '../repositorios/registro-auditoria.repositorio.js'
import { emTransacao } from '../repositorios/transacao.repositorio.js'
import { resultado as retornarResultado, type EntradaOperacao } from '../tipos/operacao.js'
import { createHash, randomBytes } from 'node:crypto'
import { criarHashSenha, verificarSenha } from '../utilitarios/senhas.js'
import { entradaAutenticacao, trocaSenha } from '../validacoes/autenticacao.validacao.js'



export async function entrar(requisicao: EntradaOperacao) {
    const validacao = entradaAutenticacao.safeParse(requisicao.corpo)
    if (!validacao.success) return retornarResultado(400, { erro: 'Dados de entrada inválidos' })
    const usuario = await repositorioUsuario().buscarUnico({ where: { email: validacao.data.email } })
    if (!usuario || !usuario.ativo || !await verificarSenha(validacao.data.senha, usuario.senhaHash)) {
      return retornarResultado(401, { erro: 'Credenciais inválidas' })
    }
    const token = randomBytes(32).toString('hex')
    const tokenHash = createHash('sha256').update(token).digest('hex')
    const expiraEm = new Date(Date.now() + 8 * 60 * 60 * 1000)
    await repositorioSessaoUsuario().criar({ data: { usuarioId: usuario.id, tokenHash, expiraEm } })
    return { dados: { usuario: { id: usuario.id, nome: usuario.nome, perfil: usuario.perfil }, token, expiraEm } }
}

export async function consultarSessao(req: EntradaOperacao) {
    return { dados: req.identidade }
}

export async function sair(requisicao: EntradaOperacao) {
    await repositorioSessaoUsuario().atualizar({ where: { tokenHash: requisicao.tokenHash! }, data: { revogadaEm: new Date() } })
    return { dados: { sessaoEncerrada: true } }
}

export async function alterarSenha(requisicao: EntradaOperacao) {
    const validacao = trocaSenha.safeParse(requisicao.corpo)
    if (!validacao.success) return retornarResultado(400, { erro: 'Dados de entrada inválidos' })
    const usuarioId = requisicao.identidade!.id
    const dados = await emTransacao(async (transacao) => {
      const usuario = await repositorioUsuario(transacao).buscarUnico({ where: { id: usuarioId } })
      if (!usuario || !await verificarSenha(validacao.data.senhaAtual, usuario.senhaHash)) return null
      await recuperacoes(transacao).revogar(usuarioId)
      await repositorioUsuario(transacao).atualizar({
        where: { id: usuarioId }, data: { senhaHash: await criarHashSenha(validacao.data.novaSenha) },
      })
      await repositorioSessaoUsuario(transacao).atualizarVarios({
        where: { usuarioId, revogadaEm: null }, data: { revogadaEm: new Date() },
      })
      await repositorioRegistroAuditoria(transacao).criar({
        data: { usuarioId, acao: 'ALTERAR_SENHA', entidade: 'usuario', entidadeId: usuarioId },
      })
      return { senhaAlterada: true as const, sessoesRevogadas: true as const }
    })
    if (!dados) return retornarResultado(401, { erro: 'Senha atual inválida' })
    return { dados }
}
