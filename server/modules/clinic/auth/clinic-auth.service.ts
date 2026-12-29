import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { createHash, randomBytes } from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { Request, Response } from "express";
import { PrismaService } from "../../prisma/prisma.service";
import { createUid, withUidRetry } from "../../../common/uid";
import { apiSuccess } from "../../../common/helper/api-response";
import { ClinicLoginDto } from "./dto/clinic-login.dto";

const ACCESS_COOKIE = "clinic_access_token";
const REFRESH_COOKIE = "clinic_refresh_token";
const DEFAULT_ACCESS_TTL_SECONDS = 15 * 60;
const DEFAULT_REFRESH_TTL_SECONDS = 7 * 24 * 60 * 60;
const DUMMY_PASSWORD_HASH = bcrypt.hashSync(
  randomBytes(24).toString("hex"),
  12,
);

const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");

type ClinicContext = {
  uid: string;
  name: string;
  email: string;
  role: string;
  actorType?: "ORGANIZATION_USER" | "SUPER_ADMIN";
  centralAccountUid: string;
  organizationUid: string;
  organizationName: string;
  centerUid: string;
  centerName: string;
};

type ClinicJwtClaims = jwt.JwtPayload & {
  sid?: string;
  actorType?: "ORGANIZATION_USER" | "SUPER_ADMIN";
  centralAccountUid?: string;
  organizationUid?: string;
  centerUid?: string;
  role?: string;
};

@Injectable()
export class ClinicAuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  private secret(name: string): string {
    const secret = this.config.get<string>(name);
    if (!secret || secret.length < 32) {
      throw new Error(`${name} must contain at least 32 characters`);
    }
    return secret;
  }

  private ttl(name: string, fallback: number): number {
    const configured = this.config.get<string>(name);
    const value = configured === undefined ? fallback : Number(configured);
    if (!Number.isSafeInteger(value) || value <= 0) {
      throw new Error(`${name} must be a positive number of seconds`);
    }
    return value;
  }

  private cookieOptions(maxAge: number) {
    return {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax" as const,
      path: "/",
      maxAge,
    };
  }

  readCookie(request: Request, name: string): string | undefined {
    const cookie = request.headers.cookie
      ?.split(";")
      .map((item) => item.trim())
      .find((item) => item.startsWith(`${name}=`));
    return cookie?.slice(name.length + 1);
  }

  private clearCookies(response: Response): void {
    const options = {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax" as const,
      path: "/",
    };
    response.clearCookie(ACCESS_COOKIE, options);
    response.clearCookie(REFRESH_COOKIE, options);
  }

  private async getActiveContext(
    userUid: string,
    pendingAsForbidden: boolean,
  ): Promise<ClinicContext> {
    const user = await this.prisma.organization_user.findUnique({
      where: { uid: userUid },
      include: {
        central_account: { include: { organizations: true } },
        center_accesses: {
          include: { center: { include: { organization: true } } },
        },
      },
    });

    if (!user || user.deleted_at) {
      throw new UnauthorizedException("Invalid credentials");
    }

    // todo: Resolve and validate the explicitly selected workspace independently
    // instead of rejecting a login because an unrelated workspace is pending.
    const pending =
      user.status === "PENDING" ||
      user.central_account.status === "PENDING" ||
      user.central_account.organizations.some(
        (organization) => organization.status === "PENDING",
      ) ||
      user.center_accesses.some(
        (access) =>
          access.status === "PENDING" ||
          access.center.status === "PENDING" ||
          access.center.organization.status === "PENDING",
      );
    if (pending) {
      if (pendingAsForbidden) {
        throw new ForbiddenException(
          "Your clinic account is pending approval. You can sign in after review.",
        );
      }
      throw new UnauthorizedException("Clinic account is pending approval");
    }

    if (user.status !== "ACTIVE" || user.central_account.status !== "ACTIVE") {
      throw new UnauthorizedException("Clinic account is inactive");
    }

    // todo: Apply valid_from and valid_to boundaries to organization and center
    // access during login and refresh.
    const centerAccess = user.center_accesses.find(
      (access) =>
        access.status === "ACTIVE" &&
        access.center.status === "ACTIVE" &&
        access.center.organization.status === "ACTIVE" &&
        access.center.organization.central_account_uid ===
          user.central_account_uid,
    );

    if (!centerAccess) {
      if (
        pendingAsForbidden &&
        user.center_accesses.some(
          (access) =>
            access.center.status === "PENDING" ||
            access.center.organization.status === "PENDING",
        )
      ) {
        throw new ForbiddenException(
          "Your clinic account is pending approval. You can sign in after review.",
        );
      }
      throw new UnauthorizedException("Clinic workspace is inactive");
    }

    return {
      uid: user.uid,
      name: user.name,
      email: user.email,
      role: centerAccess.role,
      centralAccountUid: user.central_account_uid,
      organizationUid: centerAccess.center.organization_uid,
      organizationName: centerAccess.center.organization.name,
      centerUid: centerAccess.center.uid,
      centerName: centerAccess.center.name,
    };
  }

  private createRefreshToken(
    sessionUid: string,
    userUid: string,
    centralAccountUid: string,
    extraClaims?: {
      actorType?: "ORGANIZATION_USER" | "SUPER_ADMIN";
      organizationUid?: string;
      centerUid?: string;
    },
  ): string {
    return jwt.sign(
      { centralAccountUid, ...extraClaims },
      this.secret("CLINIC_REFRESH_TOKEN_SECRET"),
      {
        algorithm: "HS256",
        subject: userUid,
        jwtid: sessionUid,
        expiresIn: this.ttl(
          "CLINIC_REFRESH_TOKEN_TTL_SECONDS",
          DEFAULT_REFRESH_TTL_SECONDS,
        ),
      },
    );
  }

  private createAccessToken(
    context: ClinicContext,
    sessionUid: string,
  ): string {
    const claims = {
      sid: sessionUid,
      ...(context.actorType ? { actorType: context.actorType } : {}),
      centralAccountUid: context.centralAccountUid,
      organizationUid: context.organizationUid,
      centerUid: context.centerUid,
      role: context.role,
    };
    return jwt.sign(claims, this.secret("CLINIC_ACCESS_TOKEN_SECRET"), {
      algorithm: "HS256",
      subject: context.uid,
      expiresIn: this.ttl(
        "CLINIC_ACCESS_TOKEN_TTL_SECONDS",
        DEFAULT_ACCESS_TTL_SECONDS,
      ),
    });
  }

  private setCookies(
    response: Response,
    context: ClinicContext,
    sessionUid: string,
    refreshToken: string,
  ): void {
    const accessTtl = this.ttl(
      "CLINIC_ACCESS_TOKEN_TTL_SECONDS",
      DEFAULT_ACCESS_TTL_SECONDS,
    );
    const refreshTtl = this.ttl(
      "CLINIC_REFRESH_TOKEN_TTL_SECONDS",
      DEFAULT_REFRESH_TTL_SECONDS,
    );
    response.cookie(
      ACCESS_COOKIE,
      this.createAccessToken(context, sessionUid),
      this.cookieOptions(accessTtl * 1000),
    );
    response.cookie(
      REFRESH_COOKIE,
      refreshToken,
      this.cookieOptions(refreshTtl * 1000),
    );
  }

  private validateTokenConfig(): void {
    this.secret("CLINIC_ACCESS_TOKEN_SECRET");
    this.secret("CLINIC_REFRESH_TOKEN_SECRET");
    const accessTtl = this.ttl(
      "CLINIC_ACCESS_TOKEN_TTL_SECONDS",
      DEFAULT_ACCESS_TTL_SECONDS,
    );
    const refreshTtl = this.ttl(
      "CLINIC_REFRESH_TOKEN_TTL_SECONDS",
      DEFAULT_REFRESH_TTL_SECONDS,
    );
    if (accessTtl > 60 * 60 || refreshTtl <= accessTtl) {
      throw new Error(
        "Clinic refresh token TTL must exceed the access token TTL, and access TTL must be at most one hour",
      );
    }
  }

  async login(dto: ClinicLoginDto, request: Request, response: Response) {
    // todo: Apply identifier-and-source login throttling and shared counters for
    // deployments that run more than one application instance.
    const email = dto.email.trim().toLowerCase();
    const users = await this.prisma.organization_user.findMany({
      where: { email: { equals: email, mode: "insensitive" } },
      select: { uid: true, password_hash: true },
    });
    const passwordFitsBcrypt = Buffer.byteLength(dto.password, "utf8") <= 72;
    const matches: string[] = [];

    for (const user of users) {
      const passwordHash = user.password_hash ?? DUMMY_PASSWORD_HASH;
      const valid = await bcrypt.compare(dto.password, passwordHash);
      if (user.password_hash && passwordFitsBcrypt && valid) {
        matches.push(user.uid);
      }
    }

    if (matches.length === 0) {
      throw new UnauthorizedException("Invalid email or password");
    }
    if (matches.length > 1) {
      throw new ConflictException(
        "This email matches multiple clinic accounts. Contact your administrator.",
      );
    }

    const context = await this.getActiveContext(matches[0], true);
    this.validateTokenConfig();
    const refreshSession = await withUidRetry(() =>
      this.prisma.$transaction(async (transaction) => {
        const sessionUid = createUid();
        const refreshToken = this.createRefreshToken(
          sessionUid,
          context.uid,
          context.centralAccountUid,
        );
        await transaction.organization_user_session.create({
          data: {
            uid: sessionUid,
            central_account_uid: context.centralAccountUid,
            organization_user_uid: context.uid,
            refresh_token_hash: hashToken(refreshToken),
            family_uid: createUid(),
            expires_at: new Date(
              Date.now() +
                this.ttl(
                  "CLINIC_REFRESH_TOKEN_TTL_SECONDS",
                  DEFAULT_REFRESH_TTL_SECONDS,
                ) *
                  1000,
            ),
            ip_address: request.ip,
            user_agent: request.get("user-agent"),
          },
        });
        await transaction.organization_user.update({
          where: { uid: context.uid },
          data: { last_login_at: new Date() },
        });
        return { sessionUid, refreshToken };
      }),
    );

    this.setCookies(
      response,
      context,
      refreshSession.sessionUid,
      refreshSession.refreshToken,
    );
    return apiSuccess(
      {
        user: {
          uid: context.uid,
          email: context.email,
          name: context.name,
          role: context.role,
          centralAccountUid: context.centralAccountUid,
          organizationUid: context.organizationUid,
          organizationName: context.organizationName,
          centerUid: context.centerUid,
          centerName: context.centerName,
        },
        redirectTo: "/clinic/dashboard",
      },
      "Login successful",
    );
  }

  private verifyRefreshToken(token: string): ClinicJwtClaims {
    const secret = this.secret("CLINIC_REFRESH_TOKEN_SECRET");
    try {
      const decoded = jwt.verify(token, secret, { algorithms: ["HS256"] });
      if (typeof decoded === "string") throw new Error("Invalid token");
      return decoded as ClinicJwtClaims;
    } catch {
      throw new UnauthorizedException("Invalid or expired clinic session");
    }
  }

  private async getSuperAdminCenterContext(
    adminUid: string,
    centerUid: string,
    expectedOrganizationUid?: string,
    expectedCentralAccountUid?: string,
  ): Promise<ClinicContext> {
    const [admin, center] = await Promise.all([
      this.prisma.admin.findUnique({
        where: { uid: adminUid },
        select: {
          uid: true,
          name: true,
          email: true,
          type: true,
          status: true,
        },
      }),
      this.prisma.center.findUnique({
        where: { uid: centerUid },
        include: {
          organization: { select: { uid: true, name: true, status: true } },
          central_account: { select: { uid: true, status: true } },
        },
      }),
    ]);

    if (!admin || admin.status !== "ACTIVE" || admin.type !== "SUPER_ADMIN") {
      throw new UnauthorizedException("Super admin session is inactive");
    }

    if (!center) {
      throw new NotFoundException("Center not found");
    }

    if (
      (expectedOrganizationUid &&
        center.organization_uid !== expectedOrganizationUid) ||
      (expectedCentralAccountUid &&
        center.central_account_uid !== expectedCentralAccountUid)
    ) {
      throw new UnauthorizedException("Clinic workspace access has changed");
    }

    if (
      center.status === "INACTIVE" ||
      center.status === "SUSPENDED" ||
      center.organization.status === "INACTIVE" ||
      center.organization.status === "SUSPENDED" ||
      center.central_account.status === "INACTIVE" ||
      center.central_account.status === "SUSPENDED"
    ) {
      throw new ForbiddenException(
        "Inactive or suspended centers cannot be accessed",
      );
    }

    return {
      uid: admin.uid,
      name: admin.name,
      email: admin.email,
      role: "ORG_ADMIN",
      actorType: "SUPER_ADMIN",
      centralAccountUid: center.central_account_uid,
      organizationUid: center.organization_uid,
      organizationName: center.organization.name,
      centerUid: center.uid,
      centerName: center.name,
    };
  }

  async accessCenterAsSuperAdmin(
    centerUid: string,
    adminUid: string,
    response: Response,
  ) {
    const context = await this.getSuperAdminCenterContext(adminUid, centerUid);
    this.validateTokenConfig();

    const sessionUid = createUid();
    const refreshToken = this.createRefreshToken(
      sessionUid,
      context.uid,
      context.centralAccountUid,
      {
        actorType: "SUPER_ADMIN",
        organizationUid: context.organizationUid,
        centerUid: context.centerUid,
      },
    );

    this.setCookies(response, context, sessionUid, refreshToken);
    return apiSuccess(
      {
        user: {
          uid: context.uid,
          email: context.email,
          name: context.name,
          role: context.role,
          actorType: context.actorType,
          centralAccountUid: context.centralAccountUid,
          organizationUid: context.organizationUid,
          organizationName: context.organizationName,
          centerUid: context.centerUid,
          centerName: context.centerName,
        },
        redirectTo: "/clinic/dashboard",
      },
      "Clinic access granted",
    );
  }

  async refresh(request: Request, response: Response) {
    const token = this.readCookie(request, REFRESH_COOKIE);
    if (!token) throw new UnauthorizedException("Refresh token required");

    const claims = this.verifyRefreshToken(token);
    if (
      typeof claims.sub !== "string" ||
      typeof claims.jti !== "string" ||
      typeof claims.centralAccountUid !== "string"
    ) {
      throw new UnauthorizedException("Invalid clinic session");
    }

    if (claims.actorType === "SUPER_ADMIN") {
      if (
        typeof claims.organizationUid !== "string" ||
        typeof claims.centerUid !== "string"
      ) {
        throw new UnauthorizedException("Invalid clinic session");
      }

      const context = await this.getSuperAdminCenterContext(
        claims.sub,
        claims.centerUid,
        claims.organizationUid,
        claims.centralAccountUid,
      );
      this.validateTokenConfig();

      const nextSessionUid = createUid();
      const nextRefreshToken = this.createRefreshToken(
        nextSessionUid,
        context.uid,
        context.centralAccountUid,
        {
          actorType: "SUPER_ADMIN",
          organizationUid: context.organizationUid,
          centerUid: context.centerUid,
        },
      );
      this.setCookies(response, context, nextSessionUid, nextRefreshToken);
      return apiSuccess(undefined, "Clinic session refreshed");
    }

    const current = await this.prisma.organization_user_session.findUnique({
      where: { uid: claims.jti },
      include: { organization_user: true },
    });
    if (
      !current ||
      current.organization_user_uid !== claims.sub ||
      current.central_account_uid !== claims.centralAccountUid ||
      current.refresh_token_hash !== hashToken(token)
    ) {
      throw new UnauthorizedException("Invalid or expired clinic session");
    }
    if (current.revoked_at && current.replaced_by_session_uid) {
      await this.prisma.organization_user_session.updateMany({
        where: { family_uid: current.family_uid, revoked_at: null },
        data: { revoked_at: new Date() },
      });
      throw new UnauthorizedException("Clinic session reuse detected");
    }
    if (
      current.revoked_at ||
      current.expires_at <= new Date() ||
      current.organization_user.deleted_at
    ) {
      throw new UnauthorizedException("Invalid or expired clinic session");
    }

    const context = await this.getActiveContext(
      current.organization_user_uid,
      false,
    );
    if (context.centralAccountUid !== current.central_account_uid) {
      throw new UnauthorizedException("Invalid clinic session");
    }
    this.validateTokenConfig();

    const nextSession = await withUidRetry(() =>
      this.prisma.$transaction(async (transaction) => {
        const revoked = await transaction.organization_user_session.updateMany({
          where: { uid: current.uid, revoked_at: null },
          data: { revoked_at: new Date() },
        });
        if (revoked.count !== 1) {
          throw new UnauthorizedException("Clinic session already refreshed");
        }

        const sessionUid = createUid();
        const refreshToken = this.createRefreshToken(
          sessionUid,
          current.organization_user_uid,
          context.centralAccountUid,
        );
        const created = await transaction.organization_user_session.create({
          data: {
            uid: sessionUid,
            central_account_uid: context.centralAccountUid,
            organization_user_uid: current.organization_user_uid,
            refresh_token_hash: hashToken(refreshToken),
            family_uid: current.family_uid,
            expires_at: new Date(
              Date.now() +
                this.ttl(
                  "CLINIC_REFRESH_TOKEN_TTL_SECONDS",
                  DEFAULT_REFRESH_TTL_SECONDS,
                ) *
                  1000,
            ),
            ip_address: request.ip,
            user_agent: request.get("user-agent"),
          },
        });
        await transaction.organization_user_session.update({
          where: { uid: current.uid },
          data: { replaced_by_session_uid: created.uid },
        });
        return { sessionUid: created.uid, refreshToken };
      }),
    );

    this.setCookies(
      response,
      context,
      nextSession.sessionUid,
      nextSession.refreshToken,
    );
    return apiSuccess(undefined, "Clinic session refreshed");
  }

  async logout(request: Request, response: Response) {
    const token = this.readCookie(request, REFRESH_COOKIE);
    if (token) {
      await this.prisma.organization_user_session.updateMany({
        where: { refresh_token_hash: hashToken(token), revoked_at: null },
        data: { revoked_at: new Date() },
      });
    }
    this.clearCookies(response);
    return apiSuccess(undefined, "Logged out");
  }

  async authenticateAccess(token: string): Promise<ClinicContext> {
    let claims: ClinicJwtClaims;
    const secret = this.secret("CLINIC_ACCESS_TOKEN_SECRET");
    try {
      const decoded = jwt.verify(token, secret, { algorithms: ["HS256"] });
      if (typeof decoded === "string") throw new Error("Invalid token");
      claims = decoded as ClinicJwtClaims;
    } catch {
      throw new UnauthorizedException("Invalid or expired clinic session");
    }

    if (
      typeof claims.sub !== "string" ||
      typeof claims.sid !== "string" ||
      typeof claims.centralAccountUid !== "string" ||
      typeof claims.organizationUid !== "string" ||
      typeof claims.centerUid !== "string"
    ) {
      throw new UnauthorizedException("Invalid clinic session");
    }

    if (claims.actorType === "SUPER_ADMIN") {
      return this.getSuperAdminCenterContext(
        claims.sub,
        claims.centerUid,
        claims.organizationUid,
        claims.centralAccountUid,
      );
    }

    const session = await this.prisma.organization_user_session.findUnique({
      where: { uid: claims.sid },
      select: {
        organization_user_uid: true,
        central_account_uid: true,
        expires_at: true,
        revoked_at: true,
      },
    });
    if (
      !session ||
      session.organization_user_uid !== claims.sub ||
      session.central_account_uid !== claims.centralAccountUid ||
      session.revoked_at ||
      session.expires_at <= new Date()
    ) {
      throw new UnauthorizedException("Invalid or expired clinic session");
    }

    const context = await this.getActiveContext(claims.sub, false);
    if (
      context.centralAccountUid !== claims.centralAccountUid ||
      context.organizationUid !== claims.organizationUid ||
      context.centerUid !== claims.centerUid
    ) {
      throw new UnauthorizedException("Clinic workspace access has changed");
    }
    return context;
  }
}
