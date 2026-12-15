import type { Prisma } from '@prisma/client'
import { prisma } from '../configuracoes/banco-de-dados.js'
export function repositorioAcessoClinicoServico(conexao:Prisma.TransactionClient=prisma){
 const e=conexao.acessoClinicoServico
 return {listar:e.findMany.bind(e),criarVarios:e.createMany.bind(e),removerVarios:e.deleteMany.bind(e)}
}
