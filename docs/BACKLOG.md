# Backlog priorizado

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
