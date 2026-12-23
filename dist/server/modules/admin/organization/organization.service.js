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
exports.OrganizationService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("../../../../prisma/generated/prisma/client");
const pagination_dto_1 = require("../../../common/dto/pagination.dto");
const prisma_service_1 = require("../../prisma/prisma.service");
let OrganizationService = class OrganizationService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async list(query = {}) {
        const { page, limit, skip } = (0, pagination_dto_1.getPagination)(query);
        const search = query.search?.trim();
        const centralAccountUid = query.central_account_uid?.trim();
        const where = {
            ...(query.status ? { status: query.status } : {}),
            ...(centralAccountUid ? { central_account_uid: centralAccountUid } : {}),
            ...(search
                ? {
                    OR: [
                        { name: { contains: search, mode: "insensitive" } },
                        { uid: { contains: search, mode: "insensitive" } },
                        {
                            central_account_uid: { contains: search, mode: "insensitive" },
                        },
                    ],
                }
                : {}),
        };
        const [items, total, organizations, active, pending, accountGroups] = await Promise.all([
            this.prisma.organization.findMany({
                where,
                orderBy: [{ name: "asc" }, { uid: "asc" }],
                skip,
                take: limit,
            }),
            this.prisma.organization.count({ where }),
            this.prisma.organization.count(),
            this.prisma.organization.count({ where: { status: client_1.Status.ACTIVE } }),
            this.prisma.organization.count({ where: { status: client_1.Status.PENDING } }),
            this.prisma.organization.groupBy({ by: ["central_account_uid"] }),
        ]);
        return {
            items,
            meta: (0, pagination_dto_1.buildPaginationMeta)(page, limit, total),
            summary: {
                organizations,
                active,
                pending,
                centralAccounts: accountGroups.length,
            },
        };
    }
};
exports.OrganizationService = OrganizationService;
exports.OrganizationService = OrganizationService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], OrganizationService);
