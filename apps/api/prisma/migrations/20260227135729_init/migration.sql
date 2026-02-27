/*
  Warnings:

  - Made the column `referenceType` on table `InventoryMovement` required. This step will fail if there are existing NULL values in that column.
  - Made the column `referenceId` on table `InventoryMovement` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "InventoryMovement" ALTER COLUMN "movementDate" SET DATA TYPE TIMESTAMPTZ(6),
ALTER COLUMN "referenceType" SET NOT NULL,
ALTER COLUMN "referenceId" SET NOT NULL;

-- AlterTable
ALTER TABLE "TruckReceiving" ADD COLUMN     "receivedHour" TIMESTAMPTZ(6),
ALTER COLUMN "cementGrade" DROP NOT NULL,
ALTER COLUMN "packaging" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "TruckReceiving_receivedHour_idx" ON "TruckReceiving"("receivedHour");

-- CreateIndex
CREATE INDEX "TruckReceiving_warehouseId_truckNo_receivedHour_idx" ON "TruckReceiving"("warehouseId", "truckNo", "receivedHour");

-- RenameIndex
ALTER INDEX "InventoryMovement_referenceType_referenceId_type_key" RENAME TO "uniq_movement_ref_type";
