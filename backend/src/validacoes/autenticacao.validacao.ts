import { z } from 'zod'

export const entradaAutenticacao = z.object({
  email: z.email().transform((valor) => valor.trim().toLowerCase()),
  senha: z.string().min(1),
}).strict()

export const trocaSenha = z.object({
  senhaAtual: z.string().min(1),
  novaSenha: z.string().min(12).max(128),
}).strict().refine((dados) => dados.senhaAtual !== dados.novaSenha, {
  message: 'A nova senha deve ser diferente da atual',
  path: ['novaSenha'],
})
