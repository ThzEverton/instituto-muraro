# Backlog priorizado

## Editor de expediente — 22/12/2026

Conferir salvamento de turnos com conflitos na agenda.

## Equipe clínica — 22/12/2026

Conferir com a equipe a leitura de expedientes irregulares no celular.

## Pareamento temporário — 22/12/2026

Validar leitura com telefone de teste, desconexão no celular e comportamento após suspensão. Envio não integrado ao pareamento.

## Revisão de interface — 22/12/2026

Conferir com a equipe os prazos e textos exibidos na lista de regras.

Conferir em celular a agenda mensal, as salas e os modelos publicados.

## Prévia de avaliação — 15/12/2026

Conferir permissões nas telas com os três perfis e vincular pacientes fictícios para testar o prontuário.

Validar login, cadastrar paciente fictício e conferir em nova sessão. Planejar fim da avaliação antes da expiração do banco.

## Recorte do MVP — 15/12/2026

- FF01: testar com PostgreSQL e no navegador a edição/inativação de salas, cancelamento de série futura e alteração de expediente com agendamentos existentes. Revisar concorrência entre criação de agendamento e alteração de expediente.
- FF02/FF03: obter da clínica campos obrigatórios da avaliação pélvica e regra de identificação do paciente/responsável que responde à pré-consulta; depois implementar e testar.
- FF04/FF05: homologar Pilates, sessões compartilhadas, renovação autorizada, divisão de repasses e política para estorno com comissão já paga. Não adotar divisão ou reversão presumida.

Atualização de 14/12/2026: consulta administrativa do prontuário implementada e testada. Falta homologação visual da aba de fichas, confirmação da clínica sobre o alcance do acesso administrativo e política de anexos privados. Escrita permanece exclusiva de profissional identificado.

Atualização de 14/12/2026: a troca voluntária de senha foi implementada e testada com PostgreSQL isolado. Permanecem recuperação administrativa, troca obrigatória da senha inicial e homologação da tela. A integração de WhatsApp por QR code depende de escolher e configurar um servidor de sessão; não há envio automático em produção.

1. **P0 — Fundação (#2, #3, #4, #5, #33):** tradução controlada, PostgreSQL/Prisma, migrações, autenticação real, vínculos clínicos, auditoria e remoção dos caminhos demo de produção.
2. **P0 — Segurança (#6, #7, #8, #9, #26):** tokens públicos, anexos privados, backup e restauração, revisão de privacidade e testes clínicos.
3. **P1 — Integração (#22, #23, #27):** contrato REST em português, frontend integrado, CI com banco efêmero e testes de persistência.
4. **P1 — FB (#10, #11, #12, #21):** cadastros, usuários, parcerias, taxas e configuração.
5. **P1 — FF agenda (#13, #14, #15):** disponibilidade, capacidade, recorrência e concorrência.
6. **P1 — FF clínica (#16, #17, #18):** prontuário, avaliações, formulários e anexos.
7. **P1 — FF planos/financeiro (#19, #20):** planos comerciais, cobranças, despesas, comissões, repasses e migração assistida (#32).
8. **P1 — FS (#24):** comunicação e relatórios após dados confiáveis.
9. **P1 — Homologação (#29):** validar regras e fluxos com a clínica.

A issue #28 presume Oracle Cloud, mas a hospedagem segue indefinida; revisar seu escopo antes de executar. Issues existentes cobrem boa parte das lacunas; não criar duplicatas apenas para espelhar a matriz.

- FS02: homologar critérios do relatório financeiro e verificar PDF com dados sintéticos em PostgreSQL descartável; ampliar relatórios somente conforme escopo aprovado.
- Implantação: configurar supervisor/reinício automático, health check de /api/v1/saude, alertas e observabilidade da API e PostgreSQL no provedor escolhido; ensaiar indisponibilidade e recuperação antes da produção.


## Pendências após complementação de 14/12/2026
- Validar modelo pélvico, critérios de acompanhamento e contagem única de sessões com a clínica; anexos ainda requerem política de retenção, inspeção de malware, backups e validação operacional.
- Agenda: validar conflitos de expediente alterado com atendimentos já agendados, edição de salas e cancelamento de série em lote. Cadastro: gestão integral de usuários, recuperação administrativa de senha e troca inicial.
- Planos: divisão entre duas profissionais, renovação autorizada e fluxo Pilates. Financeiro: contas a pagar com vencimentos, despesas recorrentes, registro e anexos de notas externas, validação contábil e política de comissões/estornos.
- Relatórios: DRE, balanço, margem e ponto de equilíbrio exigem regras e classificações contábeis ainda não validadas; custo cadastrado não constitui custo histórico de atendimento.
- WhatsApp: integração real com provedor autorizado, agendamento de disparos, envio de pré-consulta na primeira consulta, confirmação pública, aniversários e pesquisa. Implantação: migração mediante amostra autorizada, infraestrutura, backups, restauração, treinamento e homologação.


### Comunicação automática — 14/12/2026
Comunicação: validar API real e credenciais da ETH/provedor, confirmação pública, envio automático de pré-consulta, confirmação de entrega, tratamento de respostas e reconciliação de tentativas incertas. Homologar antes de ativar envio.


### Financeiro e planos — 14/12/2026
Financeiro/planos: homologar novos fluxos no navegador e no PostgreSQL; confirmar política de renovação (somente mensalidades quitadas, dia de início do ciclo, valores anteriores, sem sobreposição), referências de consentimento, divisão de repasses entre profissionais se necessária, recorrência limitada a 24 meses, nota única por despesa, proteção de arquivos e ativação do worker somente após validação. Restam relatórios gerenciais contábeis, automações externas, usuários, agenda em lote e implantação.


### Recuperação de senha em 22/12/2026

Configurar RESEND_API_KEY e EMAIL_REMETENTE no servidor, definir ORIGEM_APLICACAO com HTTPS sem barra final e validar entrega e novo login com conta de teste. Manter credenciais fora do Git.

Prévia de 22/12 — login administrativo e aviso sem configuração conferidos. Link inválido recusado em nova aba a 375 px. Ajuste para leitura do link na mesma aba aguarda nova verificação.

Reteste na prévia — 9989a22 reconheceu o link na mesma aba e recusou o token inválido em 375 px. Os três perfis entraram na prévia durante a revisão. Entrega por e-mail ainda pendente.
