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
exports.ClinicPatientService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../prisma/prisma.service");
const enums_1 = require("../../../../prisma/generated/prisma/enums");
let ClinicPatientService = class ClinicPatientService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async createPatient(createPatientDto, clinicUser) {
        const patient = await this.prisma.patient.create({
            data: {
                central_account_uid: clinicUser.centralAccountUid,
                organization_uid: clinicUser.organizationUid,
                center_uid: clinicUser.centerUid,
                first_name: createPatientDto.firstName.trim(),
                last_name: createPatientDto.lastName.trim(),
                email: createPatientDto.email?.trim().toLowerCase() || null,
                phone: createPatientDto.mobile.trim(),
                dob: new Date(createPatientDto.dob),
                sex: createPatientDto.sex?.trim() || null,
                created_by: clinicUser.uid,
                created_by_user_type: enums_1.CreatedByUserType.ORGANIZATION_USER,
                addresses: {
                    create: {
                        central_account_uid: clinicUser.centralAccountUid,
                        organization_uid: clinicUser.organizationUid,
                        address_type: createPatientDto.address.addressType,
                        address_line_1: createPatientDto.address.addressLine1.trim(),
                        address_line_2: createPatientDto.address.addressLine2?.trim() || null,
                        city: createPatientDto.address.city.trim(),
                        state: createPatientDto.address.state?.trim() || null,
                        postal_code: createPatientDto.address.postalCode?.trim() || null,
                        country_code: createPatientDto.address.countryCode,
                        is_default: createPatientDto.address.isDefault,
                    },
                },
            },
            select: {
                uid: true,
                first_name: true,
                last_name: true,
            },
        });
        return {
            id: patient.uid,
            name: `${patient.first_name} ${patient.last_name}`,
        };
    }
    async findAll(query, clinicUser) {
        const scope = {
            central_account_uid: clinicUser.centralAccountUid,
            organization_uid: clinicUser.organizationUid,
            center_uid: clinicUser.centerUid,
        };
        const where = {
            ...scope,
            ...(query.status ? { status: query.status } : {}),
            ...(query.sex ? { sex: { equals: query.sex, mode: "insensitive" } } : {}),
            ...(query.state
                ? {
                    addresses: {
                        some: {
                            ...scope,
                            status: enums_1.Status.ACTIVE,
                            state: { equals: query.state, mode: "insensitive" },
                        },
                    },
                }
                : {}),
        };
        if (query.search) {
            const terms = query.search.split(/\s+/).filter(Boolean);
            const searchConditions = [
                { first_name: { contains: query.search, mode: "insensitive" } },
                { last_name: { contains: query.search, mode: "insensitive" } },
                { email: { contains: query.search, mode: "insensitive" } },
                { phone: { contains: query.search, mode: "insensitive" } },
                { sex: { contains: query.search, mode: "insensitive" } },
                {
                    addresses: {
                        some: {
                            ...scope,
                            status: enums_1.Status.ACTIVE,
                            OR: [
                                {
                                    address_line_1: {
                                        contains: query.search,
                                        mode: "insensitive",
                                    },
                                },
                                {
                                    address_line_2: {
                                        contains: query.search,
                                        mode: "insensitive",
                                    },
                                },
                                { city: { contains: query.search, mode: "insensitive" } },
                                { state: { contains: query.search, mode: "insensitive" } },
                                {
                                    postal_code: {
                                        contains: query.search,
                                        mode: "insensitive",
                                    },
                                },
                            ],
                        },
                    },
                },
            ];
            if (terms.length > 1) {
                searchConditions.push({
                    AND: terms.map((term) => ({
                        OR: [
                            { first_name: { contains: term, mode: "insensitive" } },
                            { last_name: { contains: term, mode: "insensitive" } },
                        ],
                    })),
                });
            }
            where.OR = searchConditions;
        }
        const orderBy = query.sortBy === "name"
            ? [{ last_name: query.sortOrder }, { first_name: query.sortOrder }]
            : [
                {
                    [query.sortBy === "dob" ? "dob" : "created_at"]: query.sortOrder,
                },
            ];
        orderBy.push({ uid: "asc" });
        const [total, sexes, addresses] = await Promise.all([
            this.prisma.patient.count({ where }),
            this.prisma.patient.findMany({
                where: { ...scope, sex: { not: null } },
                distinct: ["sex"],
                orderBy: { sex: "asc" },
                select: { sex: true },
            }),
            this.prisma.patient_address.findMany({
                where: { ...scope, status: enums_1.Status.ACTIVE, state: { not: null } },
                distinct: ["state"],
                orderBy: { state: "asc" },
                select: { state: true },
            }),
        ]);
        const totalPages = Math.ceil(total / query.limit);
        const page = Math.min(query.page, Math.max(totalPages, 1));
        const patients = await this.prisma.patient.findMany({
            where,
            orderBy,
            skip: (page - 1) * query.limit,
            take: query.limit,
            select: {
                uid: true,
                first_name: true,
                last_name: true,
                email: true,
                phone: true,
                dob: true,
                sex: true,
                status: true,
                created_at: true,
                addresses: {
                    where: { ...scope, status: enums_1.Status.ACTIVE },
                    orderBy: [{ is_default: "desc" }, { created_at: "desc" }],
                    take: 1,
                    select: { city: true, state: true },
                },
            },
        });
        return {
            data: patients.map((patient) => ({
                id: patient.uid,
                name: `${patient.first_name} ${patient.last_name}`.trim(),
                email: patient.email,
                phone: patient.phone,
                dob: patient.dob?.toISOString().slice(0, 10) ?? null,
                sex: patient.sex,
                status: patient.status,
                city: patient.addresses[0]?.city ?? null,
                state: patient.addresses[0]?.state ?? null,
                createdAt: patient.created_at.toISOString(),
            })),
            meta: {
                page,
                limit: query.limit,
                total,
                totalPages,
            },
            facets: {
                sexes: sexes.flatMap((patient) => patient.sex ?? []),
                states: addresses.flatMap((address) => address.state ?? []),
            },
        };
    }
};
exports.ClinicPatientService = ClinicPatientService;
exports.ClinicPatientService = ClinicPatientService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], ClinicPatientService);
