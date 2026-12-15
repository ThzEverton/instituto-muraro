import type { Prisma } from '@prisma/client'
import { prisma } from '../configuracoes/banco-de-dados.js'
export function repositorioAnexoClinico(conexao:Prisma.TransactionClient=prisma){
  const entidade=conexao.anexoClinico
  return {criar:entidade.create.bind(entidade),listar:entidade.findMany.bind(entidade),buscarPrimeiro:entidade.findFirst.bind(entidade),contar:entidade.count.bind(entidade)}
}
