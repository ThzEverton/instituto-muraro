import type { Prisma } from '@prisma/client'
import { prisma } from '../configuracoes/banco-de-dados.js'
export function repositorioAutorizacaoRenovacao(t:Prisma.TransactionClient=prisma){const e=t.autorizacaoRenovacao;return {listar:e.findMany.bind(e),buscarUnico:e.findUnique.bind(e),criarOuAtualizar:e.upsert.bind(e),criar:e.create.bind(e),atualizar:e.update.bind(e)}}
