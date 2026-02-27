-- CreateEnum
CREATE TYPE "AuditAction" AS ENUM ('CREATE', 'UPDATE', 'DELETE');

-- AlterTable
ALTER TABLE "InventoryBatch" ALTER COLUMN "cementGrade" DROP NOT NULL,
ALTER COLUMN "packaging" DROP NOT NULL;

-- AlterTable
ALTER TABLE "InventoryMovement" ALTER COLUMN "cementGrade" DROP NOT NULL,
ALTER COLUMN "packaging" DROP NOT NULL;

-- RenameIndex
ALTER INDEX "ExchangeRate_from_to_effectiveHour_key" RENAME TO "uq_exchange_rate_pair_hour";
