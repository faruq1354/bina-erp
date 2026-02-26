"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.InventoryService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const prisma_service_1 = require("../prisma/prisma.service");
let InventoryService = class InventoryService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async handleReceiving(receivingId) {
        if (!receivingId)
            throw new common_1.BadRequestException('receivingId is required');
        return this.prisma.$transaction(async (tx) => {
            const r = await tx.truckReceiving.findUnique({
                where: { id: receivingId },
            });
            if (!r)
                throw new common_1.NotFoundException('TruckReceiving not found');
            if (!r.warehouseId)
                throw new common_1.BadRequestException('TruckReceiving.warehouseId is required');
            const tons = new client_1.Prisma.Decimal(r.tons);
            const deduction = new client_1.Prisma.Decimal(r.deductionTons ?? 0);
            const computedNet = tons.minus(deduction);
            if (computedNet.lte(0)) {
                throw new common_1.BadRequestException('Computed netTons must be > 0 (tons - deductionTons)');
            }
            // sync netTons in DB if mismatch
            if (new client_1.Prisma.Decimal(r.netTons).toString() !== computedNet.toString()) {
                await tx.truckReceiving.update({
                    where: { id: r.id },
                    data: { netTons: computedNet },
                });
            }
            // aggregate inventory uses productName (your schema)
            const productName = `CEMENT_${r.cementGrade}_${r.packaging}`;
            // per-ton costs (optional)
            const customsPerTon = r.customsTotal ? new client_1.Prisma.Decimal(r.customsTotal).div(computedNet) : null;
            // map clearingFeeTotal -> agentFeePerTon (best fit for now)
            const agentFeePerTon = r.clearingFeeTotal ? new client_1.Prisma.Decimal(r.clearingFeeTotal).div(computedNet) : null;
            const enableAgentFee = !!agentFeePerTon && agentFeePerTon.gt(0);
            const batch = await tx.inventoryBatch.create({
                data: {
                    warehouseId: r.warehouseId,
                    arrivalDate: r.receivedAt,
                    sourceType: client_1.SourceType.BORDER,
                    sourceName: r.borderPoint ?? 'UNKNOWN',
                    transportMode: client_1.TransportMode.LAND,
                    cementGrade: r.cementGrade,
                    packaging: r.packaging,
                    initialTons: computedNet,
                    remainingTons: computedNet,
                    customsPerTon,
                    agentFeePerTon,
                    enableAgentFee,
                    notes: r.notes
                        ? `FROM TRUCK_RECEIVING: ${r.id} | ${r.notes}`
                        : `FROM TRUCK_RECEIVING: ${r.id}`,
                },
            });
            const movement = await tx.inventoryMovement.create({
                data: {
                    type: client_1.MovementType.IN,
                    warehouseId: r.warehouseId,
                    batchId: batch.id,
                    cementGrade: r.cementGrade,
                    packaging: r.packaging,
                    tons: computedNet,
                    referenceType: 'TRUCK_RECEIVING',
                    referenceId: r.id,
                    memo: 'IN from TruckReceiving',
                },
            });
            await tx.inventory.upsert({
                where: {
                    warehouseId_productName: {
                        warehouseId: r.warehouseId,
                        productName,
                    },
                },
                create: {
                    warehouseId: r.warehouseId,
                    productName,
                    onHandTons: computedNet,
                },
                update: {
                    onHandTons: { increment: computedNet },
                },
            });
            return {
                ok: true,
                receivingId: r.id,
                batchId: batch.id,
                movementId: movement.id,
                productName,
                netTons: computedNet.toString(),
            };
        });
    }
};
exports.InventoryService = InventoryService;
exports.InventoryService = InventoryService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], InventoryService);
