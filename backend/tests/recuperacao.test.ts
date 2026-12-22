import { randomUUID } from 'node:crypto'
import { afterEach, expect, it, vi } from 'vitest'
import { prisma } from '../src/configuracoes/banco-de-dados.js'
import { solicitarSenha, redefinirSenha } from '../src/servicos/recuperacao.servico.js'
import { criarHashSenha, verificarSenha } from '../src/utilitarios/senhas.js'

const entrada = (corpo: unknown) => ({ corpo, parametros: {}, consulta: {} })
afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

it('informa indisponibilidade sem chave', async () => {
  vi.stubEnv('RESEND_API_KEY', '')
  expect(await solicitarSenha(entrada({email:'teste@example.test'}))).toMatchObject({status:503})
})

it.runIf(process.env.TESTAR_POSTGRES === '1')('envia link simulado de uso único e troca a senha no banco', async () => {
  const email = randomUUID() + '@example.test'
  const usuario = await prisma.usuario.create({data:{
    nome:'Teste de recuperação', email, perfil:'RECEPCAO', senhaHash:await criarHashSenha(randomUUID())
  }})
  vi.stubEnv('RESEND_API_KEY','teste')
  vi.stubEnv('EMAIL_REMETENTE','clinica@example.test')
  vi.stubEnv('ORIGEM_APLICACAO','https://clinica.test')
  const envio = vi.fn(async (_url:string, _opcoes:RequestInit) => new Response('{}'))
  vi.stubGlobal('fetch', envio)
  await solicitarSenha(entrada({email}))
  await vi.waitFor(() => expect(envio).toHaveBeenCalledOnce())
  const [url, opcoes] = envio.mock.calls[0]
  expect(url).toBe('https://api.resend.com/emails')
  const mensagem = JSON.parse(String(opcoes.body))
  expect(mensagem.to).toEqual([email])
  const token = mensagem.text.match(/https:\/\/clinica\.test\/recuperar-senha#([a-f0-9]{64})/)[1]
  const novaSenha = randomUUID()
  const pedido = entrada({token,novaSenha})
  expect(await redefinirSenha(pedido)).toEqual({dados:{alterada:true}})
  expect(await redefinirSenha(pedido)).toMatchObject({status:400})
  const atualizado = await prisma.usuario.findUniqueOrThrow({where:{id:usuario.id}})
  expect(await verificarSenha(novaSenha,atualizado.senhaHash)).toBe(true)
})
