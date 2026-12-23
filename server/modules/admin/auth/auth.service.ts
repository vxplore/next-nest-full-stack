import {
  ConflictException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { createHash, randomBytes, randomUUID } from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { Request, Response } from "express";
import { PrismaService } from "../../prisma/prisma.service";
import { LoginDto } from "./dto/login.dto";
import { SignupDto } from "./dto/signup.dto";
import { createUid, isUidCollision, withUidRetry } from "../../../common/uid";
import { apiSuccess } from "../../../common/helper/api-response";
import { UpdateAdminDto } from "./dto/admin-management.dto";

const ACCESS_COOKIE = "platform_admin_access";
const REFRESH_COOKIE = "platform_admin_refresh";
const ACCESS_MS = 15 * 60 * 1000;
const REFRESH_MS = 7 * 24 * 60 * 60 * 1000;
const dummyHash = bcrypt.hashSync(randomBytes(24).toString("hex"), 12);
const hash = (value: string) =>
  createHash("sha256").update(value).digest("hex");

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  private secret(): string {
    const secret = this.config.get<string>("ADMIN_ACCESS_TOKEN_SECRET");
    if (!secret || secret.length < 32)
      throw new Error(
        "ADMIN_ACCESS_TOKEN_SECRET must contain at least 32 characters",
      );
    return secret;
  }

  readCookie(request: Request, name: string): string | undefined {
    const cookie = request.headers.cookie
      ?.split(";")
      .map((item) => item.trim())
      .find((item) => item.startsWith(`${name}=`));
    return cookie?.slice(name.length + 1);
  }

  private setCookies(
    response: Response,
    adminUid: string,
    sessionUid: string,
    refreshToken: string,
  ): void {
    const accessToken = jwt.sign({ sid: sessionUid }, this.secret(), {
      algorithm: "HS256",
      subject: adminUid,
      expiresIn: "15m",
    });
    const base = {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax" as const,
      path: "/",
    };
    response.cookie(ACCESS_COOKIE, accessToken, { ...base, maxAge: ACCESS_MS });
    response.cookie(REFRESH_COOKIE, refreshToken, {
      ...base,
      maxAge: REFRESH_MS,
    });
  }

  clearCookies(response: Response): void {
    const options = {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax" as const,
      path: "/",
    };
    response.clearCookie(ACCESS_COOKIE, options);
    response.clearCookie(REFRESH_COOKIE, options);
  }

  async login(dto: LoginDto, request: Request, response: Response) {
    const email = dto.email.trim().toLowerCase();
    const identifier = hash(email);
    const attempts = await this.prisma.platform_admin_login_attempt.count({
      where: {
        identifier_hash: identifier,
        status: "FAILED",
        attempted_at: { gte: new Date(Date.now() - 15 * 60 * 1000) },
      },
    });
    if (attempts >= 10)
      throw new HttpException(
        "Too many login attempts. Try again later.",
        HttpStatus.TOO_MANY_REQUESTS,
      );
    const admin = await this.prisma.admin.findUnique({ where: { email } });
    const valid =
      Buffer.byteLength(dto.password, "utf8") <= 72 &&
      (await bcrypt.compare(dto.password, admin?.password_hash ?? dummyHash));
    if (!admin || !valid || admin.status !== "ACTIVE" || admin.deleted_at) {
      await withUidRetry(() =>
        this.prisma.platform_admin_login_attempt.create({
          data: {
            uid: createUid(),
            email,
            identifier_hash: identifier,
            status: "FAILED",
            platform_admin_uid: admin?.uid,
            failure_reason: "INVALID_CREDENTIALS",
            ip_address: request.ip,
            user_agent: request.get("user-agent"),
          },
        }),
      );
      throw new UnauthorizedException("Invalid credentials");
    }
    this.secret();
    const refreshToken = randomBytes(48).toString("base64url");
    const session = await withUidRetry(() =>
      this.prisma.$transaction(async (tx) => {
        const created = await tx.admin_session.create({
          data: {
            uid: createUid(),
            platform_admin_uid: admin.uid,
            refresh_token_hash: hash(refreshToken),
            family_uid: randomUUID(),
            expires_at: new Date(Date.now() + REFRESH_MS),
            created_by_uid: admin.uid,
            created_by_admin_type: admin.type,
          },
        });
        await tx.platform_admin_login_attempt.create({
          data: {
            uid: createUid(),
            email,
            identifier_hash: identifier,
            status: "SUCCESS",
            platform_admin_uid: admin.uid,
            session_uid: created.uid,
            ip_address: request.ip,
            user_agent: request.get("user-agent"),
          },
        });
        return created;
      }),
    );
    this.setCookies(response, admin.uid, session.uid, refreshToken);
    return apiSuccess(
      {
        uid: admin.uid,
        name: admin.name,
        email: admin.email,
        type: admin.type,
      },
      "Login successful",
    );
  }

  async authenticate(token: string) {
    let payload: jwt.JwtPayload;
    try {
      const decoded = jwt.verify(token, this.secret(), {
        algorithms: ["HS256"],
      });
      if (typeof decoded === "string") throw new Error();
      payload = decoded;
    } catch {
      throw new UnauthorizedException("Invalid or expired session");
    }
    if (typeof payload.sub !== "string" || typeof payload.sid !== "string")
      throw new UnauthorizedException("Invalid session");
    const session = await this.prisma.admin_session.findUnique({
      where: { uid: payload.sid },
      include: { platform_admin: true },
    });
    if (
      !session ||
      session.platform_admin_uid !== payload.sub ||
      session.revoked_at ||
      session.expires_at <= new Date() ||
      session.platform_admin.status !== "ACTIVE" ||
      session.platform_admin.deleted_at
    )
      throw new UnauthorizedException("Invalid or expired session");
    return {
      uid: session.platform_admin.uid,
      type: session.platform_admin.type,
    };
  }

  async signup(dto: SignupDto, actor: { type: string }) {
    if (actor.type !== "SUPER_ADMIN")
      throw new ForbiddenException("Super admin access required");
    if (Buffer.byteLength(dto.password, "utf8") > 72)
      throw new HttpException("Password must be at most 72 UTF-8 bytes", 400);
    const email = dto.email.trim().toLowerCase();
    if (await this.prisma.admin.findUnique({ where: { email } }))
      throw new ConflictException("Email already registered");
    let admin;
    try {
      const passwordHash = await bcrypt.hash(dto.password, 12);
      admin = await withUidRetry(() =>
        this.prisma.admin.create({
          data: {
            uid: createUid(),
            name: dto.name.trim(),
            email,
            password_hash: passwordHash,
          },
          select: {
            uid: true,
            name: true,
            email: true,
            type: true,
            status: true,
            created_at: true,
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
        throw new ConflictException("Email already registered");
      }
      throw error;
    }
    return apiSuccess(admin, "Admin created");
  }

  async refresh(request: Request, response: Response) {
    const token = this.readCookie(request, REFRESH_COOKIE);
    if (!token) throw new UnauthorizedException("Refresh token required");
    const current = await this.prisma.admin_session.findFirst({
      where: { refresh_token_hash: hash(token) },
      include: { platform_admin: true },
    });
    if (current?.revoked_at && current.replaced_by_session_uid) {
      await this.prisma.admin_session.updateMany({
        where: { family_uid: current.family_uid, revoked_at: null },
        data: { revoked_at: new Date() },
      });
      throw new UnauthorizedException("Invalid or expired session");
    }
    if (
      !current ||
      current.revoked_at ||
      current.expires_at <= new Date() ||
      current.platform_admin.status !== "ACTIVE" ||
      current.platform_admin.deleted_at
    )
      throw new UnauthorizedException("Invalid or expired session");
    this.secret();
    const nextToken = randomBytes(48).toString("base64url");
    const next = await withUidRetry(() =>
      this.prisma.$transaction(async (tx) => {
        const updated = await tx.admin_session.updateMany({
          where: { uid: current.uid, revoked_at: null },
          data: { revoked_at: new Date() },
        });
        if (updated.count !== 1)
          throw new UnauthorizedException("Session already refreshed");
        const created = await tx.admin_session.create({
          data: {
            uid: createUid(),
            platform_admin_uid: current.platform_admin_uid,
            refresh_token_hash: hash(nextToken),
            family_uid: current.family_uid,
            expires_at: new Date(Date.now() + REFRESH_MS),
            created_by_uid: current.platform_admin_uid,
            created_by_admin_type: current.platform_admin.type,
          },
        });
        await tx.admin_session.update({
          where: { uid: current.uid },
          data: { replaced_by_session_uid: created.uid },
        });
        return created;
      }),
    );
    this.setCookies(response, current.platform_admin_uid, next.uid, nextToken);
    return apiSuccess(undefined, "Session refreshed");
  }

  async logout(request: Request, response: Response) {
    const token = this.readCookie(request, REFRESH_COOKIE);
    if (token)
      await this.prisma.admin_session.updateMany({
        where: { refresh_token_hash: hash(token), revoked_at: null },
        data: { revoked_at: new Date() },
      });
    this.clearCookies(response);
    return apiSuccess(undefined, "Logged out");
  }

  async loginAttempts(actor: { type: string }) {
    if (actor.type !== "SUPER_ADMIN")
      throw new ForbiddenException("Super admin access required");
    const attempts = await this.prisma.platform_admin_login_attempt.findMany({
      orderBy: { attempted_at: "desc" },
      take: 50,
      select: {
        uid: true,
        email: true,
        status: true,
        failure_reason: true,
        ip_address: true,
        user_agent: true,
        attempted_at: true,
        platform_admin_uid: true,
      },
    });
    return apiSuccess(attempts);
  }
  async listAdmins(actor: { type: string }) {
    if (actor.type !== "SUPER_ADMIN")
      throw new ForbiddenException("Super admin access required");

    const admins = await this.prisma.admin.findMany({
      orderBy: { created_at: "desc" },
      select: {
        uid: true,
        name: true,
        email: true,
        type: true,
        status: true,
        created_at: true,
        deleted_at: true,
      },
    });
    return { success: true, data: admins };
  }
   async updateAdmin(uid: string, dto: UpdateAdminDto, actor: { type: string }) {
    if (actor.type !== "SUPER_ADMIN")
      throw new ForbiddenException("Super admin access required");

    const admin = await this.prisma.admin.findUnique({ where: { uid } });
    if (!admin || admin.deleted_at || admin.type !== "ADMIN")
      throw new NotFoundException("Admin not found");
    if (dto.password && Buffer.byteLength(dto.password, "utf8") > 72)
      throw new HttpException("Password must be at most 72 UTF-8 bytes", 400);

    const data = {
      ...(dto.name === undefined ? {} : { name: dto.name }),
      ...(dto.email === undefined
        ? {}
        : { email: dto.email.trim().toLowerCase() }),
      ...(dto.password === undefined
        ? {}
        : { password_hash: await bcrypt.hash(dto.password, 10) }),
      ...(dto.status === undefined ? {} : { status: dto.status }),
    };

    try {
      const updated = await this.prisma.$transaction(async (tx) => {
        const result = await tx.admin.update({
          where: { uid },
          data,
          select: {
            uid: true,
            name: true,
            email: true,
            type: true,
            status: true,
            created_at: true,
            deleted_at: true,
          },
        });
        if (dto.status === "INACTIVE") {
          await tx.admin_session.updateMany({
            where: { platform_admin_uid: uid, revoked_at: null },
            data: { revoked_at: new Date() },
          });
        }
        return result;
      });
      return { success: true, message: "Admin updated", data: updated };
    } catch (error) {
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "P2002"
      ) {
        throw new ConflictException("Email already registered");
      }
      throw error;
    }
  }
  async deleteAdmin(uid: string, actor: { type: string }) {
    if (actor.type !== "SUPER_ADMIN")
      throw new ForbiddenException("Super admin access required");

    const admin = await this.prisma.admin.findUnique({ where: { uid } });
    if (!admin || admin.deleted_at || admin.type !== "ADMIN")
      throw new NotFoundException("Admin not found");

    await this.prisma.$transaction(async (tx) => {
      await tx.admin.update({
        where: { uid },
        data: { status: "INACTIVE", deleted_at: new Date() },
      });
      await tx.admin_session.updateMany({
        where: { platform_admin_uid: uid, revoked_at: null },
        data: { revoked_at: new Date() },
      });
    });
    return { success: true, message: "Admin deleted" };
  }
}
