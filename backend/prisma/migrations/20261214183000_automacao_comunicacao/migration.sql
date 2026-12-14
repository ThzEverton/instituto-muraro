ALTER TYPE "TipoComunicacao" ADD VALUE 'ANIVERSARIO';
ALTER TYPE "TipoComunicacao" ADD VALUE 'SATISFACAO';
ALTER TYPE "SituacaoComunicacao" ADD VALUE 'EM_ENVIO';
ALTER TYPE "SituacaoComunicacao" ADD VALUE 'ACEITA_PROVEDOR';
ALTER TYPE "SituacaoComunicacao" ADD VALUE 'REVISAO_NECESSARIA';
ALTER TABLE "regras_comunicacao" ADD COLUMN "envio_automatico" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "mensagens_comunicacao" ADD COLUMN "tentativa_em" TIMESTAMP(3), ADD COLUMN "id_provedor" TEXT, ADD COLUMN "motivo_revisao" TEXT;
