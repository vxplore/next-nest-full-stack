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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ClinicAuthService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const crypto_1 = require("crypto");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const prisma_service_1 = require("../../prisma/prisma.service");
const uid_1 = require("../../../common/uid");
const api_response_1 = require("../../../common/helper/api-response");
const ACCESS_COOKIE = "clinic_access_token";
const REFRESH_COOKIE = "clinic_refresh_token";
const DEFAULT_ACCESS_TTL_SECONDS = 15 * 60;
const DEFAULT_REFRESH_TTL_SECONDS = 7 * 24 * 60 * 60;
const DUMMY_PASSWORD_HASH = bcryptjs_1.default.hashSync((0, crypto_1.randomBytes)(24).toString("hex"), 12);
const hashToken = (token) => (0, crypto_1.createHash)("sha256").update(token).digest("hex");
let ClinicAuthService = class ClinicAuthService {
    constructor(prisma, config) {
        this.prisma = prisma;
        this.config = config;
    }
    secret(name) {
        const secret = this.config.get(name);
        if (!secret || secret.length < 32) {
            throw new Error(`${name} must contain at least 32 characters`);
        }
        return secret;
    }
    ttl(name, fallback) {
        const configured = this.config.get(name);
        const value = configured === undefined ? fallback : Number(configured);
        if (!Number.isSafeInteger(value) || value <= 0) {
            throw new Error(`${name} must be a positive number of seconds`);
        }
        return value;
    }
    cookieOptions(maxAge) {
        return {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/",
            maxAge,
        };
    }
    readCookie(request, name) {
        const cookie = request.headers.cookie
            ?.split(";")
            .map((item) => item.trim())
            .find((item) => item.startsWith(`${name}=`));
        return cookie?.slice(name.length + 1);
    }
    clearCookies(response) {
        const options = {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/",
        };
        response.clearCookie(ACCESS_COOKIE, options);
        response.clearCookie(REFRESH_COOKIE, options);
    }
    async getActiveContext(userUid, pendingAsForbidden) {
        const user = await this.prisma.organization_user.findUnique({
            where: { uid: userUid },
            include: {
                central_account: { include: { organizations: true } },
                organization_accesses: { include: { organization: true } },
                center_accesses: {
                    include: { center: { include: { organization: true } } },
                },
            },
        });
        if (!user || user.deleted_at) {
            throw new common_1.UnauthorizedException("Invalid credentials");
        }
        const pending = user.status === "PENDING" ||
            user.central_account.status === "PENDING" ||
            user.central_account.organizations.some((organization) => organization.status === "PENDING") ||
            user.organization_accesses.some((access) => access.status === "PENDING") ||
            user.center_accesses.some((access) => access.status === "PENDING" ||
                access.center.status === "PENDING" ||
                access.center.organization.status === "PENDING");
        if (pending) {
            if (pendingAsForbidden) {
                throw new common_1.ForbiddenException("Your clinic account is pending approval. You can sign in after review.");
            }
            throw new common_1.UnauthorizedException("Clinic account is pending approval");
        }
        if (user.status !== "ACTIVE" || user.central_account.status !== "ACTIVE") {
            throw new common_1.UnauthorizedException("Clinic account is inactive");
        }
        const centerAccess = user.center_accesses.find((access) => access.status === "ACTIVE" &&
            access.center.status === "ACTIVE" &&
            access.center.organization.status === "ACTIVE" &&
            access.center.organization.central_account_uid ===
                user.central_account_uid &&
            user.organization_accesses.some((organizationAccess) => organizationAccess.organization_uid ===
                access.center.organization_uid &&
                organizationAccess.status === "ACTIVE" &&
                organizationAccess.organization.status === "ACTIVE"));
        if (!centerAccess) {
            if (pendingAsForbidden &&
                user.center_accesses.some((access) => access.center.status === "PENDING" ||
                    access.center.organization.status === "PENDING")) {
                throw new common_1.ForbiddenException("Your clinic account is pending approval. You can sign in after review.");
            }
            throw new common_1.UnauthorizedException("Clinic workspace is inactive");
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
    createRefreshToken(sessionUid, userUid, centralAccountUid) {
        return jsonwebtoken_1.default.sign({ centralAccountUid }, this.secret("CLINIC_REFRESH_TOKEN_SECRET"), {
            algorithm: "HS256",
            subject: userUid,
            jwtid: sessionUid,
            expiresIn: this.ttl("CLINIC_REFRESH_TOKEN_TTL_SECONDS", DEFAULT_REFRESH_TTL_SECONDS),
        });
    }
    createAccessToken(context, sessionUid) {
        const claims = {
            sid: sessionUid,
            centralAccountUid: context.centralAccountUid,
            organizationUid: context.organizationUid,
            centerUid: context.centerUid,
            role: context.role,
        };
        return jsonwebtoken_1.default.sign(claims, this.secret("CLINIC_ACCESS_TOKEN_SECRET"), {
            algorithm: "HS256",
            subject: context.uid,
            expiresIn: this.ttl("CLINIC_ACCESS_TOKEN_TTL_SECONDS", DEFAULT_ACCESS_TTL_SECONDS),
        });
    }
    setCookies(response, context, sessionUid, refreshToken) {
        const accessTtl = this.ttl("CLINIC_ACCESS_TOKEN_TTL_SECONDS", DEFAULT_ACCESS_TTL_SECONDS);
        const refreshTtl = this.ttl("CLINIC_REFRESH_TOKEN_TTL_SECONDS", DEFAULT_REFRESH_TTL_SECONDS);
        response.cookie(ACCESS_COOKIE, this.createAccessToken(context, sessionUid), this.cookieOptions(accessTtl * 1000));
        response.cookie(REFRESH_COOKIE, refreshToken, this.cookieOptions(refreshTtl * 1000));
    }
    validateTokenConfig() {
        this.secret("CLINIC_ACCESS_TOKEN_SECRET");
        this.secret("CLINIC_REFRESH_TOKEN_SECRET");
        const accessTtl = this.ttl("CLINIC_ACCESS_TOKEN_TTL_SECONDS", DEFAULT_ACCESS_TTL_SECONDS);
        const refreshTtl = this.ttl("CLINIC_REFRESH_TOKEN_TTL_SECONDS", DEFAULT_REFRESH_TTL_SECONDS);
        if (accessTtl > 60 * 60 || refreshTtl <= accessTtl) {
            throw new Error("Clinic refresh token TTL must exceed the access token TTL, and access TTL must be at most one hour");
        }
    }
    async login(dto, request, response) {
        const email = dto.email.trim().toLowerCase();
        const users = await this.prisma.organization_user.findMany({
            where: { email: { equals: email, mode: "insensitive" } },
            select: { uid: true, password_hash: true },
        });
        const passwordFitsBcrypt = Buffer.byteLength(dto.password, "utf8") <= 72;
        const matches = [];
        for (const user of users) {
            const passwordHash = user.password_hash ?? DUMMY_PASSWORD_HASH;
            const valid = await bcryptjs_1.default.compare(dto.password, passwordHash);
            if (user.password_hash && passwordFitsBcrypt && valid) {
                matches.push(user.uid);
            }
        }
        if (matches.length === 0) {
            throw new common_1.UnauthorizedException("Invalid email or password");
        }
        if (matches.length > 1) {
            throw new common_1.ConflictException("This email matches multiple clinic accounts. Contact your administrator.");
        }
        const context = await this.getActiveContext(matches[0], true);
        this.validateTokenConfig();
        const refreshSession = await (0, uid_1.withUidRetry)(() => this.prisma.$transaction(async (transaction) => {
            const sessionUid = (0, uid_1.createUid)();
            const refreshToken = this.createRefreshToken(sessionUid, context.uid, context.centralAccountUid);
            await transaction.organization_user_session.create({
                data: {
                    uid: sessionUid,
                    central_account_uid: context.centralAccountUid,
                    organization_user_uid: context.uid,
                    refresh_token_hash: hashToken(refreshToken),
                    family_uid: (0, uid_1.createUid)(),
                    expires_at: new Date(Date.now() +
                        this.ttl("CLINIC_REFRESH_TOKEN_TTL_SECONDS", DEFAULT_REFRESH_TTL_SECONDS) *
                            1000),
                    ip_address: request.ip,
                    user_agent: request.get("user-agent"),
                },
            });
            await transaction.organization_user.update({
                where: { uid: context.uid },
                data: { last_login_at: new Date() },
            });
            return { sessionUid, refreshToken };
        }));
        this.setCookies(response, context, refreshSession.sessionUid, refreshSession.refreshToken);
        return (0, api_response_1.apiSuccess)({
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
        }, "Login successful");
    }
    verifyRefreshToken(token) {
        const secret = this.secret("CLINIC_REFRESH_TOKEN_SECRET");
        try {
            const decoded = jsonwebtoken_1.default.verify(token, secret, { algorithms: ["HS256"] });
            if (typeof decoded === "string")
                throw new Error("Invalid token");
            return decoded;
        }
        catch {
            throw new common_1.UnauthorizedException("Invalid or expired clinic session");
        }
    }
    async refresh(request, response) {
        const token = this.readCookie(request, REFRESH_COOKIE);
        if (!token)
            throw new common_1.UnauthorizedException("Refresh token required");
        const claims = this.verifyRefreshToken(token);
        if (typeof claims.sub !== "string" ||
            typeof claims.jti !== "string" ||
            typeof claims.centralAccountUid !== "string") {
            throw new common_1.UnauthorizedException("Invalid clinic session");
        }
        const current = await this.prisma.organization_user_session.findUnique({
            where: { uid: claims.jti },
            include: { organization_user: true },
        });
        if (!current ||
            current.organization_user_uid !== claims.sub ||
            current.central_account_uid !== claims.centralAccountUid ||
            current.refresh_token_hash !== hashToken(token)) {
            throw new common_1.UnauthorizedException("Invalid or expired clinic session");
        }
        if (current.revoked_at && current.replaced_by_session_uid) {
            await this.prisma.organization_user_session.updateMany({
                where: { family_uid: current.family_uid, revoked_at: null },
                data: { revoked_at: new Date() },
            });
            throw new common_1.UnauthorizedException("Clinic session reuse detected");
        }
        if (current.revoked_at ||
            current.expires_at <= new Date() ||
            current.organization_user.deleted_at) {
            throw new common_1.UnauthorizedException("Invalid or expired clinic session");
        }
        const context = await this.getActiveContext(current.organization_user_uid, false);
        if (context.centralAccountUid !== current.central_account_uid) {
            throw new common_1.UnauthorizedException("Invalid clinic session");
        }
        this.validateTokenConfig();
        const nextSession = await (0, uid_1.withUidRetry)(() => this.prisma.$transaction(async (transaction) => {
            const revoked = await transaction.organization_user_session.updateMany({
                where: { uid: current.uid, revoked_at: null },
                data: { revoked_at: new Date() },
            });
            if (revoked.count !== 1) {
                throw new common_1.UnauthorizedException("Clinic session already refreshed");
            }
            const sessionUid = (0, uid_1.createUid)();
            const refreshToken = this.createRefreshToken(sessionUid, current.organization_user_uid, context.centralAccountUid);
            const created = await transaction.organization_user_session.create({
                data: {
                    uid: sessionUid,
                    central_account_uid: context.centralAccountUid,
                    organization_user_uid: current.organization_user_uid,
                    refresh_token_hash: hashToken(refreshToken),
                    family_uid: current.family_uid,
                    expires_at: new Date(Date.now() +
                        this.ttl("CLINIC_REFRESH_TOKEN_TTL_SECONDS", DEFAULT_REFRESH_TTL_SECONDS) *
                            1000),
                    ip_address: request.ip,
                    user_agent: request.get("user-agent"),
                },
            });
            await transaction.organization_user_session.update({
                where: { uid: current.uid },
                data: { replaced_by_session_uid: created.uid },
            });
            return { sessionUid: created.uid, refreshToken };
        }));
        this.setCookies(response, context, nextSession.sessionUid, nextSession.refreshToken);
        return (0, api_response_1.apiSuccess)(undefined, "Clinic session refreshed");
    }
    async logout(request, response) {
        const token = this.readCookie(request, REFRESH_COOKIE);
        if (token) {
            await this.prisma.organization_user_session.updateMany({
                where: { refresh_token_hash: hashToken(token), revoked_at: null },
                data: { revoked_at: new Date() },
            });
        }
        this.clearCookies(response);
        return (0, api_response_1.apiSuccess)(undefined, "Logged out");
    }
    async authenticateAccess(token) {
        let claims;
        const secret = this.secret("CLINIC_ACCESS_TOKEN_SECRET");
        try {
            const decoded = jsonwebtoken_1.default.verify(token, secret, { algorithms: ["HS256"] });
            if (typeof decoded === "string")
                throw new Error("Invalid token");
            claims = decoded;
        }
        catch {
            throw new common_1.UnauthorizedException("Invalid or expired clinic session");
        }
        if (typeof claims.sub !== "string" ||
            typeof claims.sid !== "string" ||
            typeof claims.centralAccountUid !== "string" ||
            typeof claims.organizationUid !== "string" ||
            typeof claims.centerUid !== "string") {
            throw new common_1.UnauthorizedException("Invalid clinic session");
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
        if (!session ||
            session.organization_user_uid !== claims.sub ||
            session.central_account_uid !== claims.centralAccountUid ||
            session.revoked_at ||
            session.expires_at <= new Date()) {
            throw new common_1.UnauthorizedException("Invalid or expired clinic session");
        }
        const context = await this.getActiveContext(claims.sub, false);
        if (context.centralAccountUid !== claims.centralAccountUid ||
            context.organizationUid !== claims.organizationUid ||
            context.centerUid !== claims.centerUid) {
            throw new common_1.UnauthorizedException("Clinic workspace access has changed");
        }
        return context;
    }
};
exports.ClinicAuthService = ClinicAuthService;
exports.ClinicAuthService = ClinicAuthService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        config_1.ConfigService])
], ClinicAuthService);
