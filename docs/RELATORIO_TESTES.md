# Relatório de testes

## Editor de expediente — 22/12/2026

Chrome 1440 e 375 px, sete dias, sem excesso horizontal. Inclusão e remoção de turno no sábado sem salvar. Dois turnos lado a lado no computador e empilhados no celular simulado. Tipagem e UX lint passaram.

## Equipe clínica — 22/12/2026

Chrome na prévia mostrou os três expedientes em duas linhas. Simulação no navegador preservou folga na quarta e horário diferente na sexta. Tipagem e UX lint passaram.

## Pareamento temporário — 22/12/2026

Build e tipagem locais aprovados, 20 testes passaram e 14 de banco foram ignorados. Primeiro build remoto falhou por referência local de pdf-lib, corrigida no lock. Chrome na prévia exibiu o QR e retornou ao botão de conexão após cancelamento. Sem leitura pelo celular nem envio.

## Revisão de interface — 22/12/2026

Comunicação no Chrome com administrador. Seis regras, uma aberta por vez, texto local preservado ao alternar e largura de 375 px sem excesso horizontal. Tipagem e UX lint aprovados. Sem salvar ou enviar.

Chrome 1440 × 950 na prévia, administrador. Lista mensal com fundo branco, três salas, ações agrupadas e modelo com seis perguntas aberto. Tipagem e UX lint passaram. Sem alterações de registros no teste.

## Prévia de avaliação — 15/12/2026

Versão 4e3c307 no Render. Login confirmou os três perfis. Sessão e saída com objeto JSON vazio retornaram 200 para cada conta. Saída sem corpo retornou 500. Houve 429 por limite de login e a repetição após espera passou. Sem teste visual.

Render publicou 52524b8 após corrigir a opção --prod=false rejeitada pelo pnpm. Migrações aplicadas. HTTP 200 em /sistema e /api/sistema/saude (operacional), 401 em /api/sistema/pacientes sem sessão. Login e gravação autenticada ainda não verificados.

## Recorte funcional do MVP — 15/12/2026

- `corepack pnpm --dir backend build`: aprovado.
- `corepack pnpm typecheck`: aprovado.
- `corepack pnpm --dir backend test`: 20 aprovados e 14 ignorados por ausência de `TESTAR_POSTGRES=1`.
- Com `TESTAR_POSTGRES=1`, 20 aprovados e 14 falharam porque PostgreSQL em `127.0.0.1:5433` não respondeu. Docker Desktop também não estava disponível. Não houve teste de integração das novas ações.
- `git diff --check`: sem erros de whitespace; Git informou conversão futura de CRLF para LF.
- Não houve teste de navegador nem homologação clínica ou financeira nesta etapa.

## Consulta administrativa de prontuários — 14/12/2026

- `TESTAR_POSTGRES=1 corepack pnpm --dir backend test`: 28/28 testes aprovados em PostgreSQL local isolado. A primeira execução falhou por limite de tentativas de login compartilhado no teste novo; após isolar o endereço de origem do teste, a suíte passou.
- `corepack pnpm --dir backend build` e `corepack pnpm typecheck`: aprovados.
- API local após reinício: administrador listou pacientes e consultou ficha com 3 entradas e 1 questionário fictícios; `/sistema/prontuario` respondeu HTTP 200.
- Interface não conferida visualmente em navegador nesta etapa.

## Segurança de conta — 14/12/2026

- `corepack pnpm --dir backend build`: aprovado.
- `corepack pnpm typecheck`: aprovado.
- `corepack pnpm --dir backend test`: 15 testes aprovados e 13 ignorados, incluindo os de integração por ausência de `TESTAR_POSTGRES=1`.
- Teste de integração novo cobre senha atual inválida, revogação de duas sessões, rejeição da senha antiga, acesso com a nova senha e auditoria; ainda não executado com PostgreSQL.
- Tela `/sistema/conta` não foi conferida visualmente em navegador nesta etapa.
- O Docker local não respondeu (`dockerDesktopLinuxEngine` indisponível); por isso não foi criado PostgreSQL descartável para executar o teste de integração.

Data: 26/11/2026. O teste existente `backend/tests/api.test.ts` cobre health, cadastro/inativação em memória e conflito de agenda em memória. Ele não comprova banco, autenticação, permissões, concorrência, restauração ou integração entre navegadores. Resultados da execução desta etapa devem ser registrados abaixo após execução; não inferir aprovação a partir do CI histórico.

## Execução local desta etapa

- `corepack pnpm --dir backend test`: 1 arquivo, 3 testes aprovados.
- `corepack pnpm --dir backend build`: aprovado.
- `NODE_ENV=production node backend/dist/src/server.js`: processo recusou inicialização com código 1 e mensagem explícita de bloqueio do backend demonstrativo.
- `git diff --check`: sem erros de whitespace.

Não foram executados testes com PostgreSQL, Playwright, restauração ou operação concorrente. O frontend não foi testado nesta etapa.

## Continuação com código novo

- `prisma validate`: schema válido.
- `prisma migrate deploy`: migração inicial aplicada ao PostgreSQL isolado na porta 5433.
- `corepack pnpm --dir backend test` com `TESTAR_POSTGRES=1`: 3 arquivos e 9 testes passaram; inclui login, acesso negado por perfil, cadastro persistido, inativação e logout.
- `corepack pnpm --dir backend build`: passou.
- `corepack pnpm typecheck`: passou.
- `corepack pnpm build`: passou após atualizar Next.js de 16.4.3 para 16.4.6. A versão antiga interrompia o build com aviso de vulnerabilidade.

Não houve teste de navegador nem restauração de backup. O PostgreSQL utilizado contém somente dados sintéticos criados pelos testes.

## Cadastros e agenda

- Migração `20261126170245_profissionais_servicos` aplicada somente ao PostgreSQL local isolado.
- Teste de integração validou profissional, serviço, vínculo e controle de acesso; teste unitário rejeitou expediente sobreposto e capacidade inválida.
- Teste de quatro agendamentos simultâneos para capacidade três: três respostas 201 e uma 409, após ajuste de isolamento da transação. O primeiro ensaio falhou com conflitos de serialização e foi corrigido; o ensaio repetido passou.
- Total do último ensaio: 3 arquivos e 12 testes passaram.
- Build do backend e build do Next.js passaram com a nova página de agenda.

Não houve teste visual da interface em navegador nem simulação de operações em múltiplos processos.

## Revisão de limpeza da árvore ativa — 26/11/2026

- 12 arquivos obsoletos removidos (API demonstrativa em memória e três testes históricos, mocks, componente de template e placeholders), preservados no histórico Git. Demo de fisioterapia, regras operacionais e migrações mantidos.
- Dependências diretas sem consumidores removidas: msw, @base-ui/react, class-variance-authority. MSW permanece transitivamente por Vitest; aviso de peer TypeScript >=5.9 persiste, sem falha observada. Não atualizar TypeScript apenas para eliminar o aviso sem revisão própria.
- Instalação frozen-lockfile, UX Guardrails sem findings, typecheck, build backend, build Next.js e verificação do demo aprovados.
- PostgreSQL 16 descartável: nove migrações aplicadas, 19/19 testes ativos aprovados (12 de integração, 4 de fundação, 3 de documentação). A redução de 22 para 19 decorre exclusivamente da retirada de testes da API histórica em memória.
- Sistema, demo, saúde da API e Swagger responderam HTTP 200 após limpeza. Banco local existente preservado; container temporário encerrado. Quatro resíduos compilados antigos removidos. Scripts exploratórios de auditoria arquivados fora da árvore ativa. Não houve exclusão de dados do banco nem deploy de produção.

## Refatoração MVC horizontal — 26/11/2026

- Backend reorganizado em rotas, controladores, serviços, repositórios, middlewares, validações, configurações, tipos e utilitários. Model único no Prisma. Foram preservadas as 82 operações, permissões, transações, locks e nove migrações; sem alterações no schema.
- PostgreSQL descartável: 9/9 migrações aplicadas, 22/22 testes aprovados (12 integração, 4 fundação, 4 documentação incluindo tema Swagger preexistente, 2 arquitetura). Sem escrita no banco local existente.
- Build backend, typecheck frontend e UX Guardrails aprovados. API, Swagger e sistema local responderam HTTP 200; Swagger com 82 operações. Teste de navegador completo anterior não foi repetido nesta refatoração; testes de integração exercitam os contratos e persistência. Repositórios oferecem acesso tipado; algumas projeções e filtros permanecem nos serviços. A refatoração não resolve por si só timeout, performance ou homologação clínica.
- Alterações de tema Swagger que já estavam presentes na árvore local foram preservadas e verificadas. Backup das alterações preexistentes e scripts de transformação fora do repositório.

## Relatórios — 08/12/2026

- Build backend e typecheck frontend passaram.
- Vitest: 11 testes passaram; 12 testes de integração com PostgreSQL foram ignorados por ausência de TESTAR_POSTGRES=1. Teste novo confirmou cabeçalho PDF e carregamento de uma página via pdf-lib. Swagger incluiu a rota de PDF.
- Não houve teste de navegador nem teste do download com sessão e PostgreSQL nesta etapa.
- Ajuste de interface: botão de PDF movido para o resumo Financeiro; typecheck passou após a mudança. Conferência visual manual pendente.
- PDF redesenhado: build backend e teste do gerador passaram; download autenticado respondeu HTTP 200 (application/pdf), uma página A4 renderizada e inspecionada visualmente. Valores reais não utilizados.
- Acessos clínicos: API e proxy de saúde responderam 200; login administrativo, lista de profissionais e lista de contas responderam 200. Banco de teste retornou listas vazias. Typecheck frontend passou após o ajuste de estados da tela.
- Resiliência do proxy: 3 testes passaram (GET repetido após falha transitória, POST sem repetição, 403 preservado); typecheck passou. Login e rota de acessos clínicos responderam 200 pelo proxy após o ajuste. Recuperação sob falha real do processo ainda requer ensaio em ambiente de homologação.
- Fluxo de pré-consulta com dados sintéticos em PostgreSQL isolado: cadastro, agendamento, publicação, emissão, consulta pública, envio, status Respondido e leitura no prontuário pelo fisioterapeuta passaram. Link usado retornou 410; segundo link pendente retornou 200; página pública respondeu 200. Interface visual e preenchimento manual pelo usuário permanecem para validação.


## 14/12/2026 — Complementação de módulos
- PostgreSQL sintético 127.0.0.1:5433/instituto_muraro_teste: três migrações aditivas aplicadas. 7 arquivos de teste, 31 testes aprovados (incluindo integração); validação de dor fora da escala, plano, adendo, anexo inválido, download autorizado e bloqueio após revogação, local domiciliar e agenda individual.
- Build backend e typecheck frontend aprovados; UX guardrails sem achados; git diff --check sem achados.
- Playwright Chromium, dados fictícios: cinco verificações aprovadas: local domiciliar e ficha direta; plano estruturado finalizado; evolução com dor zero; upload/download privado; botão indisponível sem vínculo. Não houve teste visual específico de QR Code e consolidado financeiro nem homologação em ambiente de produção.


### Comunicação automática — 14/12/2026
Comunicação automática: 34 testes aprovados incluindo integração PostgreSQL, duplicidade concorrente, autorização revogada, aceite simulado, timeout sem reenvio e janela de 24 h. Nenhuma chamada HTTP externa.


### Financeiro e planos — 14/12/2026
Complementação financeiro/planos: migração aditiva 20261214185000 aplicada ao PostgreSQL isolado; build, TypeScript, UX lint, diff --check e suíte existente com 34 testes aprovados após última revisão. A criação dos novos cenários específicos foi bloqueada pela ferramenta; não há homologação ponta a ponta dos novos fluxos, nem revisão visual do PDF alterado. Backend local reiniciado, saúde HTTP 200, worker de renovação desativado.


### Recuperação de senha em 22/12/2026

PostgreSQL 17 temporário com todas as migrações aplicadas, 36 testes aprovados. Resend simulado, troca persistida, reutilização recusada e indisponibilidade sem chave verificada. TypeScript do frontend e compilação do backend passaram. Sem entrega real.

Prévia de 22/12 — login administrativo e aviso sem configuração conferidos. Link inválido recusado em nova aba a 375 px. Ajuste para leitura do link na mesma aba aguarda nova verificação.

Reteste na prévia — 9989a22 reconheceu o link na mesma aba e recusou o token inválido em 375 px. Os três perfis entraram na prévia durante a revisão. Entrega por e-mail ainda pendente.
