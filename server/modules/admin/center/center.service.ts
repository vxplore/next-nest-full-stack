import {
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  CreatedByUserType,
  Prisma,
  Status,
} from "../../../../prisma/generated/prisma/client";
import { createUid, isUidCollision, withUidRetry } from "../../../common/uid";
import {
  buildPaginationMeta,
  getPagination,
} from "../../../common/dto/pagination.dto";
import { PrismaService } from "../../prisma/prisma.service";
import { CenterListQueryDto, CreateCenterDto } from "./dto/center.dto";

@Injectable()
export class CenterService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateCenterDto, adminUid: string) {
    const centralAccount = await this.prisma.central_account.findUnique({
      where: { uid: dto.centralAccountUid },
      select: { uid: true },
    });
    if (!centralAccount) {
      throw new NotFoundException("Central account not found");
    }

    const organization = await this.prisma.organization.findFirst({
      where: {
        uid: dto.organizationUid,
        central_account_uid: centralAccount.uid,
      },
      select: { uid: true },
    });
    if (!organization) {
      throw new NotFoundException(
        "Organization not found for the specified central account",
      );
    }

    try {
      return await withUidRetry(() =>
        this.prisma.center.create({
          data: {
            uid: createUid(),
            central_account_uid: centralAccount.uid,
            organization_uid: organization.uid,
            name: dto.clinicName,
            code: dto.identifier,
            timezone: dto.timezone || "Asia/Kolkata",
            address: dto.address ?? null,
            email: dto.email,
            phone: dto.phone ?? null,
            status: Status.PENDING,
            created_by: adminUid,
            created_by_user_type: CreatedByUserType.SUPER_ADMIN,
          },
          include: {
            central_account: {
              select: {
                uid: true,
                owner_user_uid: true,
                name: true,
                status: true,
              },
            },
            organization: {
              select: { uid: true, name: true },
            },
          },
        }),
      );
    } catch (error) {
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "P2002" &&
        !isUidCollision(error)
      ) {
        throw new ConflictException("Clinic identifier already exists");
      }
      throw error;
    }
  }

  async list(query: CenterListQueryDto = {}) {
    const { page, limit, skip } = getPagination(query);
    const search = query.search?.trim();

    const where: Prisma.centerWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              { uid: { contains: search, mode: "insensitive" } },
              { code: { contains: search, mode: "insensitive" } },
              { email: { contains: search, mode: "insensitive" } },
              { phone: { contains: search, mode: "insensitive" } },
              { address: { contains: search, mode: "insensitive" } },
              {
                central_account_uid: { contains: search, mode: "insensitive" },
              },
              {
                central_account: {
                  name: { contains: search, mode: "insensitive" },
                },
              },
              { organization_uid: { contains: search, mode: "insensitive" } },
              {
                organization: {
                  name: { contains: search, mode: "insensitive" },
                },
              },
            ],
          }
        : {}),
    };

    const [items, total, centers, active, pending, accountGroups] =
      await Promise.all([
        this.prisma.center.findMany({
          where,
          include: {
            central_account: {
              select: {
                uid: true,
                owner_user_uid: true,
                name: true,
                status: true,
              },
            },
            organization: {
              select: {
                uid: true,
                name: true,
              },
            },
          },
          orderBy: [{ name: "asc" }, { uid: "asc" }],
          skip,
          take: limit,
        }),
        this.prisma.center.count({ where }),
        this.prisma.center.count(),
        this.prisma.center.count({ where: { status: Status.ACTIVE } }),
        this.prisma.center.count({ where: { status: Status.PENDING } }),
        this.prisma.center.groupBy({ by: ["central_account_uid"] }),
      ]);

    return {
      items,
      meta: buildPaginationMeta(page, limit, total),
      summary: {
        centers,
        active,
        pending,
        centralAccounts: accountGroups.length,
      },
    };
  }
}
