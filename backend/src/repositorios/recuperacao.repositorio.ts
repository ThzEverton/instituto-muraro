import type { Prisma } from '@prisma/client'
import { prisma } from '../configuracoes/banco-de-dados.js'
export function recuperacoes(t:Prisma.TransactionClient=prisma){
  const tabela=t.recuperacaoSenha
  return {
    emitir:(usuarioId:string,tokenHash:string,expiraEm:Date)=>tabela.upsert({
      where:{usuarioId},create:{usuarioId,tokenHash,expiraEm},update:{tokenHash,expiraEm}
    }),
    obter:(tokenHash:string)=>tabela.findUnique({where:{tokenHash},include:{usuario:true}}),
    consumir:(tokenHash:string)=>tabela.deleteMany({where:{tokenHash,expiraEm:{gt:new Date()}}}),
    revogar:(usuarioId:string)=>tabela.deleteMany({where:{usuarioId}})
  }
}
