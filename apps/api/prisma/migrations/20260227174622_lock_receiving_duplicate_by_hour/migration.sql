/*
  Warnings:

  - A unique constraint covering the columns `[warehouseId,truckNo,receivedHour]` on the table `TruckReceiving` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "TruckReceiving_warehouseId_truckNo_receivedHour_idx";

-- CreateIndex
CREATE UNIQUE INDEX "TruckReceiving_warehouseId_truckNo_receivedHour_key" ON "TruckReceiving"("warehouseId", "truckNo", "receivedHour");
