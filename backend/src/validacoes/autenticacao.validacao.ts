import { z } from 'zod'

export const solicitar = z.object({email:z.string().trim().toLowerCase().pipe(z.email())}).strict()
export const redefinir = z.object({token:z.string().regex(/^[a-f0-9]{64}$/),novaSenha:z.string().min(12).max(128)}).strict()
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
