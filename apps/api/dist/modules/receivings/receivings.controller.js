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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReceivingsController = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../prisma/prisma.service");
const client_1 = require("@prisma/client");
const receivings_service_1 = require("./receivings.service");
let ReceivingsController = class ReceivingsController {
    prisma;
    receivingsService;
    constructor(prisma, receivingsService) {
        this.prisma = prisma;
        this.receivingsService = receivingsService;
    }
    // GET /api/receivings?take=50
    async list(take) {
        const t = Math.min(Number(take ?? 50), 200);
        return this.prisma.truckReceiving.findMany({
            orderBy: { receivedAt: 'desc' },
            take: t,
        });
    }
    // POST /api/receivings
    async create(body) {
        const receivedAtRaw = body?.receivedAt;
        const tonsRaw = body?.tons;
        const deductionTonsRaw = body?.deductionTons;
        const cementGradeRaw = body?.cementGrade;
        const packagingRaw = body?.packaging;
        const warehouseId = body?.warehouseId ?? null;
        const borderPoint = body?.borderPoint ?? null;
        const truckNo = body?.truckNo ?? null;
        const driverName = body?.driverName ?? null;
        const notes = body?.notes ?? null;
        // --- normalize numbers ---
        const tons = Number(tonsRaw ?? 0);
        const deductionTons = Number(deductionTonsRaw ?? 0);
        if (!Number.isFinite(tons) || tons <= 0) {
            return { success: false, error: 'tons must be a positive number' };
        }
        if (!Number.isFinite(deductionTons) || deductionTons < 0) {
            return { success: false, error: 'deductionTons must be >= 0' };
        }
        const netTons = Math.max(tons - deductionTons, 0);
        // --- normalize date ---
        const receivedAt = receivedAtRaw ? new Date(receivedAtRaw) : new Date();
        if (isNaN(receivedAt.getTime())) {
            return { success: false, error: 'receivedAt is invalid date' };
        }
        // --- enums ---
        const cementGrade = cementGradeRaw;
        const packaging = packagingRaw;
        try {
            const r = await this.receivingsService.create({
                receivedAt,
                state: client_1.TruckState.RECEIVED,
                tons,
                deductionTons,
                netTons,
                cementGrade,
                packaging,
                warehouseId,
                borderPoint,
                truckNo,
                driverName,
                notes,
            });
            return { success: true, data: r };
        }
        catch (e) {
            return { success: false, error: e?.message ?? 'create failed' };
        }
    }
};
exports.ReceivingsController = ReceivingsController;
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, common_1.Query)('take')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], ReceivingsController.prototype, "list", null);
__decorate([
    (0, common_1.Post)(),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], ReceivingsController.prototype, "create", null);
exports.ReceivingsController = ReceivingsController = __decorate([
    (0, common_1.Controller)('receivings'),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        receivings_service_1.ReceivingsService])
], ReceivingsController);
