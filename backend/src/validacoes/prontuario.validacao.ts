import { z } from 'zod'

const identificador = z.string().min(1).max(100)
export const vinculo = z.object({ pacienteId: identificador, profissionalId: identificador, ativo: z.boolean() }).strict()
export const conta = z.object({ profissionalId: identificador, email: z.email().max(254), senha: z.string().min(12).max(128) }).strict()
export const associacao = z.object({ profissionalId: identificador, usuarioId: identificador }).strict()
const tipos = z.enum(['ANAMNESE', 'AVALIACAO', 'EVOLUCAO', 'ADENDO', 'PLANO_TERAPEUTICO'])
const campoClinico = z.string().trim().max(4000).optional()
export const dadosClinicos = z.object({
  dor: z.number().int().min(0).max(10).optional(),
  queixa: campoClinico, historico: campoClinico, limitacoes: campoClinico,
  objetivos: campoClinico, frequencia: campoClinico,
  sessoesPrevistas: z.number().int().min(1).max(500).optional(),
  sessaoNumero: z.number().int().min(1).max(500).optional(),
  conduta: campoClinico, resposta: campoClinico, orientacoes: campoClinico,
}).strict()
export const entrada = z.object({ tipo: tipos, texto: z.string().trim().min(1).max(30000), dadosClinicos: dadosClinicos.optional(), registroOriginalId: identificador.nullable().optional() }).strict()
export const edicao = entrada.extend({ versao: z.number().int().positive(), finalizar: z.boolean().default(false) }).strict()
export const consultaVinculos = z.object({ profissionalId: identificador })
export const consultaPacientesClinicos = z.object({ busca: z.string().max(150).optional(), pagina: z.coerce.number().int().min(1).max(10000).default(1) })

export const anexoClinico = z.object({
 nome:z.string().trim().min(1).max(180).refine(n=>!/[\\/\x00-\x1f\x7f]/.test(n)),
 mime:z.enum(['application/pdf','image/jpeg','image/png']),
 conteudo:z.string().min(4).max(6990508).regex(/^[A-Za-z0-9+/]+={0,2}$/),
}).strict()

export const acessoServicos = z.object({profissionalId:identificador,servicoIds:z.array(identificador).max(1000).refine(ids=>new Set(ids).size===ids.length),todos:z.boolean().default(false)}).strict().refine(v=>!v.todos||v.servicoIds.length===0)
