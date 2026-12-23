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
exports.CentralAccountService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("../../../../prisma/generated/prisma/client");
const pagination_dto_1 = require("../../../common/dto/pagination.dto");
const prisma_service_1 = require("../../prisma/prisma.service");
let CentralAccountService = class CentralAccountService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async list(query = {}) {
        const { page, limit, skip } = (0, pagination_dto_1.getPagination)(query);
        const search = query.search?.trim();
        const where = {
            ...(query.status ? { status: query.status } : {}),
            ...(search
                ? {
                    OR: [
                        { name: { contains: search, mode: "insensitive" } },
                        { uid: { contains: search, mode: "insensitive" } },
                        {
                            owner_user: {
                                is: { name: { contains: search, mode: "insensitive" } },
                            },
                        },
                        {
                            owner_user: {
                                is: { email: { contains: search, mode: "insensitive" } },
                            },
                        },
                    ],
                }
                : {}),
        };
        const [items, total, accounts, active, organizations, users] = await Promise.all([
            this.prisma.central_account.findMany({
                where,
                include: {
                    owner_user: {
                        select: { uid: true, name: true, email: true },
                    },
                    _count: {
                        select: {
                            organizations: true,
                            centers: true,
                            users: true,
                        },
                    },
                },
                orderBy: [{ name: "asc" }, { uid: "asc" }],
                skip,
                take: limit,
            }),
            this.prisma.central_account.count({ where }),
            this.prisma.central_account.count(),
            this.prisma.central_account.count({ where: { status: client_1.Status.ACTIVE } }),
            this.prisma.organization.count(),
            this.prisma.organization_user.count(),
        ]);
        return {
            items,
            meta: (0, pagination_dto_1.buildPaginationMeta)(page, limit, total),
            summary: {
                accounts,
                active,
                organizations,
                users,
            },
        };
    }
};
exports.CentralAccountService = CentralAccountService;
exports.CentralAccountService = CentralAccountService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], CentralAccountService);
