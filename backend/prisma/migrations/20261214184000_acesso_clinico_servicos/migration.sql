CREATE TABLE "acessos_clinicos_servicos" (
"profissional_id" TEXT NOT NULL REFERENCES "profissionais"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
"servico_id" TEXT NOT NULL REFERENCES "servicos"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
"criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
PRIMARY KEY ("profissional_id","servico_id")
);
CREATE INDEX "acessos_clinicos_servicos_servico_id_idx" ON "acessos_clinicos_servicos"("servico_id");
