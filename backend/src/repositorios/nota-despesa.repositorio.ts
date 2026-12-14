import type { Prisma } from '@prisma/client'
import { prisma } from '../configuracoes/banco-de-dados.js'
export function repositorioNotaDespesa(t:Prisma.TransactionClient=prisma){const e=t.notaDespesa;return {criar:e.create.bind(e),buscarUnico:e.findUnique.bind(e)}}
