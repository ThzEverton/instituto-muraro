# Estado da implementação — 26/11/2026

## Editor de expediente — 22/12/2026

Editor semanal na prévia 3b98d75 com turnos por dia e atalho de almoço.

## Equipe clínica — 22/12/2026

Prévia 810bd8f agrupa dias consecutivos com horários iguais e permite expandir outros horários.

## Pareamento temporário — 22/12/2026

Prévia 8ac047f com MURARO_PAREAMENTO=temporario. Administrador inicia conexão isolada com Baileys. Arquivos temporários locais, sem garantia de continuidade. Usar número de teste e remover o aparelho no celular.

## Revisão de interface — 22/12/2026

Prévia 5d37627 com seis regras recolhíveis, prazo e situação. Envio manual preservado.

Prévia a8c3a4a publicada com fundo opaco no calendário, cartão de salas, ações agrupadas e leitura de modelos.

## Prévia de avaliação — 15/12/2026

Três contas individuais provisionadas na prévia com senhas distintas, profissional fictício e preservação da conta original.

Prévia gratuita publicada em https://muraro-previa-asd7.onrender.com/sistema com API local ao serviço e PostgreSQL isolado. Banco expira em 14/01/2027. Senha inicial no painel Render, variável SENHA_INICIAL_PREVIA. Usar somente dados fictícios.

## Recorte funcional do MVP — 15/12/2026

Agenda: adicionadas edição e inativação de salas pela interface e API, cancelamento dos atendimentos futuros de uma série pela interface e API, e recusa de alteração de expediente que deixaria atendimentos futuros fora do horário. O histórico de agendamentos permanece. A implementação ainda precisa de teste de integração com PostgreSQL e verificação visual. A etapa não foi marcada como concluída.

Prontuário, pré-consulta e financeiro: modelo pélvico, identificação de respondente, divisão de repasses e política de estorno de comissão paga aguardam regras da clínica. Fluxos existentes de Pilates, sessões compartilhadas e renovação autorizada precisam de homologação funcional específica.

## Consulta administrativa de prontuários — 14/12/2026

O perfil ADMINISTRADOR pode listar todos os pacientes e consultar prontuários, questionários respondidos, registros finalizados e rascunhos pela mesma sessão. A interface `/sistema/prontuario` oferece abas de fichas e gestão de acessos. Consultas continuam auditadas. A criação e finalização de registros permanecem restritas ao fisioterapeuta para preservar autoria clínica. RECEPCAO continua sem acesso. Build backend, tipagem frontend e 28 testes com PostgreSQL local isolado passaram. Acesso administrativo conferido via API local com registros fictícios. Homologação clínica e visual ainda pendentes.

## Segurança de conta — 14/12/2026

Adicionada troca da própria senha em `/sistema/conta` e `/api/v1/autenticacao/alterar-senha`. A API verifica a senha atual, exige nova senha de 12 a 128 caracteres diferente da anterior, registra auditoria e revoga todas as sessões na mesma transação. O proxy remove o cookie após sucesso. Build do backend, tipagem do frontend e testes com PostgreSQL isolado passaram. Recuperação administrativa e troca obrigatória da senha inicial continuam pendentes; a etapa de segurança não está concluída.

## Auditoria

Branch de trabalho: `feature/fundacao-portugues-auditoria`, criada de `develop` (`8bb0aa1`). `main`, `qa` e `feature/backend-prisma-foundation` existem localmente e no remoto. A PR [#34](https://github.com/ThzEverton/instituto-muraro/pull/34) segue aberta em rascunho contra `develop`; seu próprio texto declara falta de banco real, RBAC e backups. Não houve merge.

Frontend Next.js demonstrativo: `app/page.tsx` grava dados em `localStorage`; `lib/mock-api.ts` ainda faz parte do protótipo. Backend Fastify: `backend/src/store.ts` contém arrays em memória; `/api/v1/auth/login` devolve token demonstrativo. `backend/prisma/schema.prisma` usa identificadores ingleses e não é usado pelas rotas. Não há migrations versionadas. O CI compila e testa o protótipo, mas não comprova persistência nem segurança clínica.

O [repositório](https://github.com/ThzEverton/instituto-muraro) está **público** apesar da descrição de sistema privado. Recomenda-se torná-lo privado após autorização do responsável; a visibilidade não foi alterada.

Foi adicionado bloqueio de inicialização do backend demonstrativo em `NODE_ENV=production`. Isto impede exposição acidental do login demo enquanto a fundação real é desenvolvida; não substitui a autenticação nem a persistência.

O script `backend start` apontava para `dist/server.js`, mas o build emite `dist/src/server.js`; o caminho foi corrigido.

## Progresso verificável

| Grupo | Desenvolvimento concluído | Testes completos | Homologação |
| --- | ---: | ---: | ---: |
| FB (7 funções) | 0/7 | 0/7 | 0/7 |
| FF (6 funções) | 0/6 | 0/6 | 0/6 |
| FS (2 funções) | 0/2 | 0/2 | 0/2 |

Há telas e rotas parciais, registradas na matriz. Nenhuma cumpre todos os critérios de conclusão do briefing.

## Próxima tarefa técnica

Concluir a tradução controlada de contratos e schema, criar migração PostgreSQL inicial não destrutiva, conectar repositórios Prisma, implementar autenticação e sessões persistentes, depois integrar o frontend. Os critérios de #2, #3, #4, #5, #22, #23 e #33 têm prioridade. Não usar a PR #34 como fundação pronta.

## Continuação da fundação nesta sessão

Foi criado o servidor novo em `backend/src/servidor.ts`, que substitui o servidor demo nos scripts. O schema e a migração inicial usam nomes de domínio em português. Autenticação com senha scrypt, sessão persistida com token em hash, expiração, logout e perfis no servidor foi implementada para as rotas novas. O cadastro, consulta, busca, edição e inativação de pacientes usam Prisma e auditoria em transação. O Next.js ganhou `/sistema` e um proxy com cookie HttpOnly para esse fluxo. A tela demonstrativa antiga permanece isolada e ainda não foi refatorada.

A migração inicial foi aplicada **somente** ao PostgreSQL sintético isolado em Docker na porta 5433. O teste de integração com banco passou, mas a interface ainda não passou por teste de navegador. Nenhuma função FB foi marcada como concluída, porque as demais partes do escopo e a integração global ainda faltam.

Próxima tarefa: completar responsáveis e histórico de paciente; vincular profissionais e serviços; implementar recuperação de senha, acesso clínico por vínculo e proteção de anexos. Depois migrar as demais telas do protótipo para a API.

## Cadastros e agenda — continuação

Foram implementados os cadastros operacionais de profissionais e serviços, com vínculo persistente, expediente semanal, capacidade, edição/inativação e auditoria. A agenda nova em `/sistema/agenda` usa FullCalendar com visualizações diária, semanal e mensal. O servidor valida expediente, habilitação do serviço, duração, bloqueios, conflitos e capacidade. Gravações do mesmo profissional e dia são serializadas por trava transacional no PostgreSQL.

Ainda faltam bloqueios pela interface, recorrência, locais, feriados, férias, confirmação pública e políticas completas de vínculo clínico. A agenda permanece **parcialmente implementada**. Os cadastros FB02/FB03 também permanecem parciais pelos campos e regras ainda ausentes.

Próxima tarefa de código: completar bloqueios/recorrência/capacidade por local, depois prontuário com vínculo profissional-paciente. A integração do protótipo antigo com as rotas novas continua pendente.

## Bloqueios externos

Conteúdo clínico de fisioterapia pélvica, regras comerciais de desconto/comissão, critérios contábeis e aceite operacional dependem da clínica. Hospedagem e credenciais de integração seguem indefinidas. Trabalho local independente pode continuar.


## Retomada via Desktop Commander — 26/11/2026

Concluídos os bloqueios manuais de um dia por profissional, desbloqueio pela agenda, visualização dos bloqueios, consulta de disponibilidade e contagem de vagas. A API usa a mesma trava transacional dos agendamentos e registra auditoria. Migração conferida no PostgreSQL local isolado (porta 5433). Todos os 13 testes passaram, incluindo bloqueio, recusa de agendamento e liberação de vagas; tipagem e builds passaram. A interface ainda requer homologação visual.

Próximos blocos: recorrência, locais e capacidade por local, feriados/férias; prontuário e autorização por vínculo profissional-paciente. Não há deploy nem alteração de hospedagem.

## Salas e recorrencia

Criados modelos Sala e SerieAgendamento, migracao aditiva e integracao da agenda com cadastro de sala e repeticao de 2 a 52 sessoes em intervalos de 1 a 4 semanas. Criacao de serie em transacao atomica; conflitos de paciente e capacidade da sala validados no servidor. Migracao aplicada somente ao PostgreSQL local de testes. 14 testes passaram, incluindo reversao integral de serie com conflito; builds e tipagem aprovados. Pendentes: edicao/inativacao de salas, cancelamento em lote da serie, feriados/ferias e teste visual.

## Feriados e ferias

AusenciaAgenda implementa periodos inclusivos de ate 91 dias, globais ou por profissional. A agenda exibe o periodo, bloqueia novos atendimentos e disponibilidade, e exige reagendamento/cancelamento de atendimentos existentes antes do fechamento. Criacao e reabertura restritas ao administrador e auditadas. Migracao aplicada no banco sintetico local. 15 testes aprovados, builds e tipagem aprovados. Feriados sao cadastrados manualmente, sem calendario externo. Pendente homologacao visual e restantes funcoes clinicas/financeiras.

## Prontuario clinico - primeira etapa

Implementados VinculoClinico, associacao de usuario a profissional, provisionamento de contas clinicas pelo administrador, autorizacao/revogacao de vinculos, listagem de pacientes autorizados e prontuario com anamnese, avaliacao, evolucao e adendo em texto livre. Rascunhos sao privados do autor; registros finalizados sao visiveis a profissionais autorizados, imutaveis na API e protegidos por trigger PostgreSQL. Auditoria de consultas e alteracoes, controle de versao e tela /sistema/prontuario integrados. Administrador e recepcao nao recebem conteudo clinico. Migracao aditiva aplicada exclusivamente no PostgreSQL local sintetico; 16 testes aprovados, incluindo revogacao, permissao, imutabilidade direta no banco, tipagem e builds. Pendentes: homologacao visual, formularios estruturados e pre-consulta, anexos privados, assinatura digital quando aplicavel, troca obrigatoria de senha inicial, recuperacao de senha, politicas de retencao, revisao LGPD e seguranca de producao. Nao usar dados reais antes da homologacao.

## Formularios digitais e pre-consulta

Modelos com editor de seis tipos de perguntas, obrigatoriedade, ordenacao, procedimento e versoes imutaveis apos publicacao. Agenda emite links individuais com token aleatorio (hash no banco, fragmento no navegador), validade de 1 a 168 horas, reemissao/revogacao e um unico envio validado em transacao. A pagina /pre-consulta nao requer conta; /sistema/formularios permite administrar modelos e links. Respostas originais autodeclaradas ficam no prontuario dos profissionais autorizados, separadas de registros clinicos assinados; administracao/recepcao veem somente metadados de entrega. Triggers protegem modelos publicados e respostas. Migracao local sintetica aplicada, 17 testes aprovados (validacao, concorrencia, expiracao, revogacao por reemissao, autorizacao e imutabilidade), builds/tipagem aprovados. Pendente homologacao visual, validacao dos questionarios pela clinica, fluxo de identidade do paciente, envio automatizado WhatsApp, revisao LGPD e seguranca de producao. Proximo bloco: planos, mensalidades, renovacoes e financeiro; regras comerciais devem ser configuraveis e validadas. Nao usar dados reais nem deploy antes de homologacao.

## Documentacao Swagger operacional

48 operacoes em 33 caminhos e dez grupos, OpenAPI 3.0.3, schemas Zod de entrada compartilhados, contratos de saida, exemplos ficticios, codigos HTTP, Bearer Token e perfis. Interface /docs/, especificacao /docs/json e /docs/yaml. Hook exige documentacao para novas rotas; Swagger desabilitado em producao por padrao. Guia docs/SWAGGER.md. Testes de cobertura, exemplos Zod, endpoints e bloqueio de rota sem documentacao aprovados; suite completa 20/20 com PostgreSQL local. Pendente revisao visual interativa e homologacao de contratos com o frontend. Nenhuma migracao necessaria.

## Planos, financeiro, parcerias e configuracao

Planos/pacotes e mensalidades com contratos historicos, renovacao manual, parcelas mensais com arredondamento em centavos, desconto de parceria preservado e consumo unico por atendimento concluido. Cobranca avulsa, baixas parciais e integrais, taxas versionadas, despesas, estornos com motivo, comissoes manuais sobre liquido e registro de repasse. Resumo de caixa por periodo; saldo a receber atual. Configuracao cadastral da clinica. Area /sistema/financeiro com seis abas e entrada pela agenda. Financeiro restrito ao administrador; catalogos de planos/parcerias e configuracao disponiveis tambem a recepcao. Sem integracao bancaria, renovacao automatica ou emissao fiscal. Regras provisoriamente adotadas devem ser homologadas (comissao unica por recebimento sobre liquido, taxa informada, uso de sessao apos conclusao, validade em dias, parcelas mensais). Estorno com comissao paga bloqueado; faltam politica de reversao e cancelamento de contrato. Migracao local aditiva 8 aplicada, 21 testes aprovados, Swagger atualizado, frontend/backend compilados. Nao usar em producao antes de homologar regras e seguranca.

## Comunicacao e fila WhatsApp

Quatro regras configuraveis (confirmacao de agenda, lembrete, cobranca a vencer, renovacao), autorizacao de contato vinculada ao numero atual, fila idempotente, revalidacao antes do preparo, historico e auditoria, permissao por perfil, pagina /sistema/comunicacao e comando comunicacao:gerar. Envio manual via WhatsApp, confirmado pelo operador; nao ha integracao com provedor ou entrega automatica. Regras desabilitadas por padrao. Migracao local 9 aplicada, suite 22/22 aprovada, Swagger e builds atualizados. Guia docs/COMUNICACAO.md. Pendentes: escolha de provedor/hospedagem, agendamento do gerador, envio e retorno reais, anexos privados, importacao assistida, revisao visual, regras comerciais e homologacao de seguranca.

## Integração do frontend original

Interface operacional unificada no layout e componentes originais de fisioterapia. Raiz redireciona para /sistema, demonstração preservada e separada em /demo. Login real e navegação por perfil; painel /api/v1/painel/resumo com indicadores do PostgreSQL; pacientes com tabela, modal e perfil lateral; profissionais/serviços com tabelas e modais originais; agenda em calendário/lista; demais módulos integrados ao layout. Pré-consulta com identidade do formulário original. Origem local do proxy corrigida sem liberar origem externa. Suite 22/22 e teste de navegador scripts/verificar-interface-local.mjs aprovado. Ver docs/FRONTEND_INTEGRADO.md para limitações e homologação pendente.

## Limpeza de código legado

A descrição inicial deste documento é histórica. A API demonstrativa em memória, seus testes históricos, mocks desconectados, componente de template sem consumidor e imagens placeholder foram retirados da árvore ativa. O demo de fisioterapia, as migrações, as rotas operacionais e os testes reais foram preservados. Scripts exploratórios de auditoria foram arquivados fora do projeto.

## Refatoração MVC

A estrutura vertical anterior foi substituída por MVC horizontal. Os endpoints, schema, migrações e regras existentes foram preservados; detalhes em docs/ARCHITECTURE.md. A arquitetura não equivale à homologação de produção.

## Relatórios — 08/12/2026

- FS02 permanece parcial. O resumo em /sistema/financeiro oferece o botão de PDF para o período aplicado pela rota autenticada /api/v1/financeiro/relatorio/pdf. A rota /sistema/relatorios redireciona para Financeiro. O mesmo serviço calcula JSON e PDF; acesso somente ADMINISTRADOR. Não foram criados relatórios clínicos.
- Pendem homologação dos critérios contábeis e teste integrado com PostgreSQL nesta etapa.
- PDF financeiro redesenhado com cabeçalho, saldo e a receber em destaque, composição do caixa e critério de leitura. Modelo de uma página conferido por renderização local com dados sintéticos.
- Acessos clínicos: tela agora distingue carregamento, erro transitório e ausência de profissionais no banco de teste; oferece nova tentativa e acesso ao cadastro de fisioterapeutas.
- Resiliência da API interna: leituras GET têm uma nova tentativa limitada para falhas de conexão e HTTP 502/503/504; escritas não são repetidas. Falha persistente retorna 503 com mensagem clara e sem cache. A implantação ainda precisa de supervisor de processos, health check e monitoramento configurados na hospedagem escolhida.
- Cenário de homologação local (dados inteiramente fictícios, PostgreSQL isolado): paciente, fisioterapeuta com conta, vínculo clínico, serviço, dois agendamentos e modelo publicado criados. Um link foi respondido e outro permanece pendente para teste manual. Isto não conclui a homologação do módulo.


## Complementação funcional local — 14/12/2026
Prontuário: campos clínicos estruturados (dor 0–10, queixa, histórico, limitações, objetivos, frequência, sessões previstas e número de sessão, conduta, resposta e orientações); plano terapêutico finalizado com validação no backend; adendos com referência relacional ao original finalizado. PDF clínico e gráfico de dor real quando há pelo menos duas datas distintas. Registros em texto livre anteriores foram preservados.
Anexos privados: PDF/JPEG/PNG até 5 MiB e 100 arquivos por paciente; armazenamento binário no PostgreSQL, listagem sem conteúdo, acesso por perfil/vínculo, auditoria de listagem, inclusão e download. Verificação de assinatura inicial do arquivo não substitui antivírus nem validação integral. Sem exclusão pela interface.
Agenda: calendário individual, acesso direto ao prontuário quando autorizado, indicação explícita quando falta vínculo, locais clínica/Pilates/domicílio e intervalo semanal de almoço por divisão do expediente existente. O intervalo não cancela atendimentos previamente agendados.
Formulários: QR Code gerado localmente a partir do link individual, status destacado, modelo pélvico inicial editável e sujeito à validação clínica. Serviços: custo direto estimado opcional, sem atribuição automática de custo a registros antigos. Financeiro: consolidação de comissões por profissional e aviso visual de término de contratos em até 15 dias; renovação segue manual.
Três migrações aditivas aplicadas exclusivamente ao PostgreSQL sintético. Build backend, typecheck, UX lint e 31 testes com integração PostgreSQL aprovados; Playwright local confirmou local domiciliar, navegação direta, plano, evolução com dor zero, envio e download de anexo e bloqueio por vínculo revogado. Dados fictícios de QA permanecem no banco de teste. Não foi realizado deploy nem homologação integral.


### Comunicação automática — 14/12/2026
Comunicação: ciclo de fila e envio condicionado ao adaptador, autorização por regra e paciente, aniversário e satisfação após atendimento, janela de 24 h, estados de aceite/revisão, sem reenvio incerto. Provedor real não configurado; confirmação por link e pré-consulta automática pendentes.


### Financeiro e planos — 14/12/2026
Financeiro e planos (complementação local): contas a pagar com vencimento e baixa manual, distinção entre cancelamento de conta em aberto e estorno de pagamento, séries mensais de 1–24 lançamentos, nota fiscal externa em PDF por despesa e indicadores de obrigações no resumo/PDF. Contratos podem compartilhar saldo de sessões entre até dois profissionais habilitados; renovação de mensalidades exige autorização registrada, preserva as condições contratadas e só cria novo ciclo quando quitado, ativo e sem sobreposição. Processamento periódico disponível por configuração, mantido desativado no ambiente local até homologação. Sem débito automático. Registros anteriores preservados.


### Recuperação de senha em 22/12/2026

Login com solicitação e redefinição por link de uso único (15 minutos). A troca revoga sessões. A entrega via Resend continua pendente.

Prévia de 22/12 — login administrativo e aviso sem configuração conferidos. Link inválido recusado em nova aba a 375 px. Ajuste para leitura do link na mesma aba aguarda nova verificação.

Reteste na prévia — 9989a22 reconheceu o link na mesma aba e recusou o token inválido em 375 px. Os três perfis entraram na prévia durante a revisão. Entrega por e-mail ainda pendente.
