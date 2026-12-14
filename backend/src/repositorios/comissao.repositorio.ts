import type { Prisma } from '@prisma/client'
import { prisma } from '../configuracoes/banco-de-dados.js'

/** Acesso tipado a comissao; aceita a conexão da transação existente. */
export function repositorioComissao(conexao: Prisma.TransactionClient = prisma) {
  const entidade = conexao.comissao
  return {
    agregar: entidade.aggregate.bind(entidade),
    agruparPorProfissional: (where: Prisma.ComissaoWhereInput) => entidade.groupBy({by:['profissionalId'],where,_sum:{valorCentavos:true},_count:{_all:true}}),
    criar: entidade.create.bind(entidade),
    listar: entidade.findMany.bind(entidade),
    buscarUnico: entidade.findUnique.bind(entidade),
    atualizar: entidade.update.bind(entidade),
  }
}
