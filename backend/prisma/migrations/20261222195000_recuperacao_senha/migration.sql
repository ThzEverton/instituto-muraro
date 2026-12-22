CREATE TABLE "recuperacoes_senha" (
  "usuario_id" TEXT PRIMARY KEY REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "token_hash" TEXT NOT NULL UNIQUE,
  "expira_em" TIMESTAMP(3) NOT NULL
);
