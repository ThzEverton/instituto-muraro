ALTER TYPE "TipoEntradaClinica" ADD VALUE 'PLANO_TERAPEUTICO';
ALTER TABLE "entradas_prontuario" ADD COLUMN "dados_clinicos" JSONB, ADD COLUMN "registro_original_id" TEXT;
CREATE INDEX "entradas_prontuario_registro_original_id_idx" ON "entradas_prontuario"("registro_original_id");
ALTER TABLE "entradas_prontuario" ADD CONSTRAINT "entradas_prontuario_registro_original_id_fkey" FOREIGN KEY ("registro_original_id") REFERENCES "entradas_prontuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "entradas_prontuario" ADD CONSTRAINT "entrada_clinica_adendo_coerente" CHECK ("registro_original_id" IS NULL OR ("tipo" = 'ADENDO' AND "registro_original_id" <> "id"));
ALTER TABLE "entradas_prontuario" ADD CONSTRAINT "entrada_clinica_dados_objeto" CHECK ("dados_clinicos" IS NULL OR jsonb_typeof("dados_clinicos") = 'object');
