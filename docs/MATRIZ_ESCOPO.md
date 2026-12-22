# Matriz do escopo contratado

## Editor de expediente — 22/12/2026

FB02 parcial. Inclusão e remoção de turnos agrupadas por dia.

## Equipe clínica — 22/12/2026

FB02 parcial. Resumo de expedientes ajustado na listagem de profissionais.

## Pareamento temporário — 22/12/2026

FS01 parcial. QR de conexão temporária disponível ao administrador. Disparos automáticos continuam desativados.

## Revisão de interface — 22/12/2026

FS01 parcial. Revisão da interface de regras publicada, sem ativação de integração externa.

FF01 e FF03 receberam ajustes visuais e consulta de modelos, ainda com homologação pendente.

## Prévia de avaliação — 15/12/2026

FB04 permanece parcial. Login e sessão dos três perfis conferidos na prévia.

FF06 conta com prévia temporária no Render, sem migração clínica ou aceite. FF01 teve o proxy ajustado para salas e cancelamento de série. Contagem de conclusão mantida.

Atualização de 15/12/2026: FF01 recebeu edição/inativação de salas, cancelamento de série futura e proteção ao alterar expediente; teste de integração e homologação visual pendentes. FF02/FF03 e FF04/FF05 seguem parciais: critérios clínicos, identificação de respondente, Pilates, divisão de repasses, renovação e estorno precisam de validação funcional e, onde aplicável, decisão da clínica. Nenhuma contagem de conclusão foi alterada.

Atualização de 14/12/2026: FF02 permite consulta de todo o prontuário pelo ADMINISTRADOR, com auditoria; escrita clínica continua com o fisioterapeuta vinculado. Testes de permissão e consulta passaram em PostgreSQL isolado. FF02 segue parcial até homologação visual, anexos privados e critérios clínicos.

Atualização de 14/12/2026: FB04 ganhou troca da própria senha, auditoria e revogação de sessões. O teste de integração passou em PostgreSQL isolado; FB04 continua parcial e a contagem de funcionalidades concluídas não muda.

Status: **parcialmente implementada** significa somente protótipo ou parte do fluxo; nenhuma linha está testada ou homologada de ponta a ponta. Prioridade P0/P1. Critério comum de aceite: interface, backend, PostgreSQL, autorização, validação, erros, integração, testes e documentação em português.

| Código | Classe | Módulo / descrição | Prioridade | Status | Dependência | Arquivos atuais | Issue | Testes atuais | Critério adicional / bloqueio |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| FB01 | FB | Pacientes e responsáveis | P1 | Parcialmente implementada | Fundação | `app/sistema/`, `backend/src/servidor.ts` | #10 | Demo básico | Duplicidade, vínculos e histórico preservado |
| FB02 | FB | Profissionais | P1 | Parcialmente implementada | Fundação | `app/sistema/`, `backend/src/servidor.ts` | #11 | Nenhum completo | CREFITO e expediente |
| FB03 | FB | Serviços e procedimentos | P1 | Parcialmente implementada | Fundação | `app/sistema/`, `backend/src/servidor.ts` | #12 | Nenhum completo | Capacidade e custos |
| FB04 | FB | Usuários, autenticação e permissões | P0 | Parcialmente implementada | Banco | `backend/src/servidor.ts`, `backend/prisma/schema.prisma` | #2, #3, #21 | Nenhum real | Login/sessões e RBAC persistentes; demo proibida |
| FB05 | FB | Parcerias e descontos | P1 | Em desenvolvimento | FB01, FB03 | `app/page.tsx` | Lacuna a revisar | Nenhum | Percentuais dependem da clínica |
| FB06 | FB | Taxas de pagamento | P1 | Em desenvolvimento | FB03 | `app/page.tsx` | Lacuna a revisar | Nenhum | Histórico de taxas imutável |
| FB07 | FB | Configurações da clínica | P1 | Em desenvolvimento | Fundação | `app/page.tsx` | #21 | Nenhum | Persistência e permissões |
| FF01 | FF | Agenda completa | P1 | Parcialmente implementada | FB01–FB03 | `app/sistema/`, `backend/src/servidor.ts` | #13–#15 | Conflito demo | Recorrência, capacidade e concorrência reais |
| FF02 | FF | Prontuário clínico | P0 | Parcialmente implementada | FB04 | `backend/src/servidor.ts` | #3, #5, #7, #17, #18 | Nenhum real | Vínculo, integridade e anexos privados |
| FF03 | FF | Formulários e pré-consulta | P1 | Parcialmente implementada | FF01, FF02 | `app/pre-consulta/page.tsx`, `backend/src/servidor.ts` | #6, #16 | Nenhum real | Versões, respostas e tokens persistentes; conteúdo clínico a validar |
| FF04 | FF | Planos, mensalidades e renovação | P1 | Em desenvolvimento | FF01, FF05 | `app/page.tsx` | Lacuna a revisar | Nenhum | Autorização de renovação e idempotência |
| FF05 | FF | Financeiro e comissões | P1 | Parcialmente implementada | FB05, FB06 | `app/sistema/`, `backend/src/servidor.ts` | #19, #20 | Nenhum real | Saldos, estornos e repasses auditáveis; regras a validar |
| FF06 | FF | Migração e implantação assistida | P1 | Não iniciada | Demais FF | `docs/ROADMAP.md` | #32 | Nenhum | Migração controlada; hospedagem indefinida |
| FS01 | FS | WhatsApp e automações | P1 | Parcialmente implementada | FF01, FF03, FF04 | `app/page.tsx` | Lacuna a revisar | Nenhum | Escopo contratado sem API oficial; canal/provedor a definir |
| FS02 | FS | Painel e relatórios | P1 | Parcialmente implementada | FF05 | `app/page.tsx` | #24 | Nenhum real | Relatório financeiro por período e PDF implementados; critérios contábeis e homologação pendentes |

## Desenvolvimento, testes e homologação

Contagem por funcionalidade concluída: **0/15** em desenvolvimento, **0/15** em testes completos e **0/15** em homologação. FB **0/7**, FF **0/6**, FS **0/2**. Os testes demo existentes não satisfazem os critérios completos.


## Complementação de 14/12/2026
FF01: agenda individual com mês/semana/dia, locais de atendimento e ação de almoço semanal via expediente. FF02: plano terapêutico, campos estruturados, escala de dor, anexos privados básicos e PDF; vínculo relacional de adendo. FF03: QR local, modelo pélvico preliminar e status de links. FB03: custo direto estimado opcional. FF04: alerta visual de vencimento até 15 dias. FF05: consolidação de comissões por profissional. FS02: relatório clínico com gráfico de dor registrada. As linhas permanecem parciais até verificar os critérios restantes e homologação da clínica; não equivale a conclusão dos 15 itens.


### Comunicação automática — 14/12/2026
Comunicação: implementado motor automático, adaptador HTTPS configurável, regras de aniversário e satisfação por WhatsApp; integração real, confirmação por link e coleta de respostas ainda não homologadas.


### Financeiro e planos — 14/12/2026
FF04 e FF05: implementados os complementos de compartilhamento de sessões, renovação autorizada, contas a pagar, recorrência mensal finita e notas externas. Validação funcional específica ainda pendente; relatórios contábeis permanecem fora desta etapa.


### Recuperação de senha em 22/12/2026

Acesso ao sistema — recuperação por e-mail em validação. A homologação depende de remetente autorizado e conta com endereço acessível.

Prévia de 22/12 — login administrativo e aviso sem configuração conferidos. Link inválido recusado em nova aba a 375 px. Ajuste para leitura do link na mesma aba aguarda nova verificação.

Reteste na prévia — 9989a22 reconheceu o link na mesma aba e recusou o token inválido em 375 px. Os três perfis entraram na prévia durante a revisão. Entrega por e-mail ainda pendente.
