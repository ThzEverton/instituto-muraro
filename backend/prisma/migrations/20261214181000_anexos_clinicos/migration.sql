CREATE TABLE "anexos_clinicos" (
"id" TEXT NOT NULL PRIMARY KEY,
"paciente_id" TEXT NOT NULL REFERENCES "pacientes"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
"autor_id" TEXT NOT NULL,
"autor_nome" TEXT NOT NULL,
"nome" TEXT NOT NULL,
"mime" TEXT NOT NULL,
"tamanho" INTEGER NOT NULL CHECK ("tamanho" BETWEEN 1 AND 5242880),
"conteudo" BYTEA NOT NULL,
"criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
CONSTRAINT anexo_tamanho_coerente CHECK (octet_length("conteudo") = "tamanho"),
CONSTRAINT anexo_mime_permitido CHECK ("mime" IN ('application/pdf','image/jpeg','image/png'))
);
CREATE INDEX "anexos_clinicos_paciente_id_criado_em_idx" ON "anexos_clinicos"("paciente_id","criado_em");
