"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PrismaService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
function withSoftDeleteFilter(params) {
    // Apply deletedAt: null by default on find queries (unless explicitly set)
    const action = params.action;
    const model = params.model;
    if (!model)
        return params;
    const isFind = action === 'findUnique' ||
        action === 'findFirst' ||
        action === 'findMany' ||
        action === 'count' ||
        action === 'aggregate' ||
        action === 'groupBy';
    if (!isFind)
        return params;
    params.args = params.args ?? {};
    params.args.where = params.args.where ?? {};
    // if the query already sets deletedAt, respect it
    if (params.args.where.deletedAt === undefined) {
        params.args.where.deletedAt = null;
    }
    return params;
}
let PrismaService = class PrismaService extends client_1.PrismaClient {
    async onModuleInit() {
        // Soft delete default filter
        this.$use(async (params, next) => {
            params = withSoftDeleteFilter(params);
            return next(params);
        });
        await this.$connect();
    }
};
exports.PrismaService = PrismaService;
exports.PrismaService = PrismaService = __decorate([
    (0, common_1.Injectable)()
], PrismaService);
