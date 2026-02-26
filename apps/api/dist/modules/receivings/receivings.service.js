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
exports.ReceivingsService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../prisma/prisma.service");
const client_1 = require("@prisma/client");
let ReceivingsService = class ReceivingsService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async create(data) {
        return this.prisma.$transaction(async (tx) => {
            // 1️⃣ ساخت Receiving
            const receiving = await tx.truckReceiving.create({
                data,
            });
            // 2️⃣ چک اجباری بودن warehouse
            if (!receiving.warehouseId) {
                throw new common_1.BadRequestException('warehouseId is required for movement');
            }
            console.log('Movement code reached');
            const mv = await tx.inventoryMovement.create({
                data: {
                    warehouseId: receiving.warehouseId,
                    type: client_1.MovementType.IN,
                    tons: receiving.tons,
                    referenceType: 'TRUCK_RECEIVING',
                    referenceId: receiving.id,
                    memo: `Receiving ${receiving.id}`,
                    movementDate: receiving.receivedAt,
                    cementGrade: receiving.cementGrade,
                    packaging: receiving.packaging,
                },
            });
            console.log('✅ Movement created:', mv.id);
            return receiving;
        });
    }
};
exports.ReceivingsService = ReceivingsService;
exports.ReceivingsService = ReceivingsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], ReceivingsService);
