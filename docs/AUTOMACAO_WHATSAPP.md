# Comunicação automática — Instituto Muraro

## Configuração
- Em Comunicação > Regras e mensagens, habilite a regra e personalize o texto. O envio automático é uma autorização separada por regra, desativada inicialmente.
- Confirme autorização de contato no cadastro do paciente; mudanças de número ou revogação impedem novos envios.
- O lembrete de agenda com antecedência 1 entra na janela de 24 horas antes do atendimento. O ciclo roda a cada minuto enquanto o backend estiver online; não há garantia de disparo em um segundo específico. Cobrança e renovação usam data civil de São Paulo; aniversário usa o dia atual; satisfação usa dias após atendimento concluído. Aniversários de 29/02 são enviados apenas quando a data existe. As regras não devem incluir conteúdo clínico, informações sensíveis ou valores. Para mensagens opcionais (aniversário e satisfação), confirme que a autorização do paciente abrange o contato.

## Modos no servidor
- MURARO_COMUNICACAO_MODO=manual: sem ciclo automático, operador gera/prepara.
- MURARO_COMUNICACAO_MODO=fila: ciclo a cada minuto, sem contato externo.
- MURARO_COMUNICACAO_MODO=envio: ciclo e disparo das regras autorizadas, somente quando URL e token estiverem configurados. Sem adaptador válido, gera fila e não envia.

## Contrato proposto do adaptador ETH
O endpoint HTTPS deve ser autorizado e implementado/validado pelo responsável pela integração. Não é uma especificação presumida de Evolution, Meta ou outro fornecedor.
POST com Authorization: Bearer <token>, Idempotency-Key: <id da mensagem>, Content-Type: application/json.
Corpo: {"idempotencyKey":"<id>","telefone":"55...","mensagem":"texto"}.
Resposta esperada: HTTP 2xx e {"accepted":true,"messageId":"<referência do provedor>"}.
O adaptador deve honrar a chave de idempotência e não registrar conteúdo sensível em logs. Defina MURARO_WHATSAPP_URL e MURARO_WHATSAPP_TOKEN somente no ambiente protegido do backend; não no frontend nem no Git.
Aceite não é comprovação de entrega ou leitura. Resposta ambígua, timeout ou interrupção ficam em Revisão necessária, sem reenvio automático. Confira o provedor antes de qualquer reenvio. A fila mantém estado, horário e referência do provedor. Desative o envio da regra antes de preparar manualmente. Não altere o modo durante uma operação de envio manual em andamento.

## Limites
Sem provedor real configurado; nenhum disparo externo realizado. Não há callback de entrega, resposta automática do paciente, link público de confirmação, disparo de formulário na primeira consulta nem pesquisa com coleta estruturada de respostas. Satisfação é solicitação de retorno pelo WhatsApp. O backend precisa permanecer online; em produção, validar execução, autorização, retenção e tratamento de dados com a clínica. Não há reconciliação de tentativas incertas pelo aplicativo ainda.
