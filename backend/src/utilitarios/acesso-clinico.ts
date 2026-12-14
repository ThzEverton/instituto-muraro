import type { Prisma } from '@prisma/client'
const situacoes:Prisma.EnumSituacaoAgendamentoFilter={in:['AGENDADO','AGUARDANDO_CONFIRMACAO','CONFIRMADO','EM_ATENDIMENTO','CONCLUIDO']}
// Revogação manual prevalece sobre agenda e autorização por serviço.
export function acessoPacientePorProfissional(profissionalId:string):Prisma.PacienteWhereInput {
 return {OR:[
   {vinculosClinicos:{some:{profissionalId,ativo:true}}},
   {ativo:true,vinculosClinicos:{none:{profissionalId}},agendamentos:{some:{situacao:situacoes,OR:[{profissionalId},{servico:{ativo:true,acessosClinicos:{some:{profissionalId}}}}]}}}
 ]}
}
