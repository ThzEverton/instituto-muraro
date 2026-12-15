CREATE TYPE "LocalAtendimento" AS ENUM ('CLINICA','PILATES','DOMICILIO');
ALTER TABLE "agendamentos" ADD COLUMN "local_atendimento" "LocalAtendimento";
ALTER TABLE "servicos" ADD COLUMN "custo_direto_centavos" INTEGER CHECK ("custo_direto_centavos" >= 0);
