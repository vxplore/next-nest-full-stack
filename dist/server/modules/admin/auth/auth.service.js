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
exports.AuthService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const crypto_1 = require("crypto");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const prisma_service_1 = require("../../prisma/prisma.service");
const uid_1 = require("../../../common/uid");
const api_response_1 = require("../../../common/helper/api-response");
const ACCESS_COOKIE = "platform_admin_access";
const REFRESH_COOKIE = "platform_admin_refresh";
const ACCESS_MS = 15 * 60 * 1000;
const REFRESH_MS = 7 * 24 * 60 * 60 * 1000;
const dummyHash = bcryptjs_1.default.hashSync((0, crypto_1.randomBytes)(24).toString("hex"), 12);
const hash = (value) => (0, crypto_1.createHash)("sha256").update(value).digest("hex");
let AuthService = class AuthService {
    constructor(prisma, config) {
        this.prisma = prisma;
        this.config = config;
    }
    secret() {
        const secret = this.config.get("ADMIN_ACCESS_TOKEN_SECRET");
        if (!secret || secret.length < 32)
            throw new Error("ADMIN_ACCESS_TOKEN_SECRET must contain at least 32 characters");
        return secret;
    }
    readCookie(request, name) {
        const cookie = request.headers.cookie
            ?.split(";")
            .map((item) => item.trim())
            .find((item) => item.startsWith(`${name}=`));
        return cookie?.slice(name.length + 1);
    }
    setCookies(response, adminUid, sessionUid, refreshToken) {
        const accessToken = jsonwebtoken_1.default.sign({ sid: sessionUid }, this.secret(), {
            algorithm: "HS256",
            subject: adminUid,
            expiresIn: "15m",
        });
        const base = {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/",
        };
        response.cookie(ACCESS_COOKIE, accessToken, { ...base, maxAge: ACCESS_MS });
        response.cookie(REFRESH_COOKIE, refreshToken, {
            ...base,
            maxAge: REFRESH_MS,
        });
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
    async login(dto, request, response) {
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
            throw new common_1.HttpException("Too many login attempts. Try again later.", common_1.HttpStatus.TOO_MANY_REQUESTS);
        const admin = await this.prisma.admin.findUnique({ where: { email } });
        const valid = Buffer.byteLength(dto.password, "utf8") <= 72 &&
            (await bcryptjs_1.default.compare(dto.password, admin?.password_hash ?? dummyHash));
        if (!admin || !valid || admin.status !== "ACTIVE" || admin.deleted_at) {
            await (0, uid_1.withUidRetry)(() => this.prisma.platform_admin_login_attempt.create({
                data: {
                    uid: (0, uid_1.createUid)(),
                    email,
                    identifier_hash: identifier,
                    status: "FAILED",
                    platform_admin_uid: admin?.uid,
                    failure_reason: "INVALID_CREDENTIALS",
                    ip_address: request.ip,
                    user_agent: request.get("user-agent"),
                },
            }));
            throw new common_1.UnauthorizedException("Invalid credentials");
        }
        this.secret();
        const refreshToken = (0, crypto_1.randomBytes)(48).toString("base64url");
        const session = await (0, uid_1.withUidRetry)(() => this.prisma.$transaction(async (tx) => {
            const created = await tx.admin_session.create({
                data: {
                    uid: (0, uid_1.createUid)(),
                    platform_admin_uid: admin.uid,
                    refresh_token_hash: hash(refreshToken),
                    family_uid: (0, crypto_1.randomUUID)(),
                    expires_at: new Date(Date.now() + REFRESH_MS),
                    created_by_uid: admin.uid,
                    created_by_admin_type: admin.type,
                },
            });
            await tx.platform_admin_login_attempt.create({
                data: {
                    uid: (0, uid_1.createUid)(),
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
        }));
        this.setCookies(response, admin.uid, session.uid, refreshToken);
        return (0, api_response_1.apiSuccess)({
            uid: admin.uid,
            name: admin.name,
            email: admin.email,
            type: admin.type,
        }, "Login successful");
    }
    async authenticate(token) {
        let payload;
        try {
            const decoded = jsonwebtoken_1.default.verify(token, this.secret(), {
                algorithms: ["HS256"],
            });
            if (typeof decoded === "string")
                throw new Error();
            payload = decoded;
        }
        catch {
            throw new common_1.UnauthorizedException("Invalid or expired session");
        }
        if (typeof payload.sub !== "string" || typeof payload.sid !== "string")
            throw new common_1.UnauthorizedException("Invalid session");
        const session = await this.prisma.admin_session.findUnique({
            where: { uid: payload.sid },
            include: { platform_admin: true },
        });
        if (!session ||
            session.platform_admin_uid !== payload.sub ||
            session.revoked_at ||
            session.expires_at <= new Date() ||
            session.platform_admin.status !== "ACTIVE" ||
            session.platform_admin.deleted_at)
            throw new common_1.UnauthorizedException("Invalid or expired session");
        return {
            uid: session.platform_admin.uid,
            type: session.platform_admin.type,
        };
    }
    async signup(dto, actor) {
        if (actor.type !== "SUPER_ADMIN")
            throw new common_1.ForbiddenException("Super admin access required");
        if (Buffer.byteLength(dto.password, "utf8") > 72)
            throw new common_1.HttpException("Password must be at most 72 UTF-8 bytes", 400);
        const email = dto.email.trim().toLowerCase();
        if (await this.prisma.admin.findUnique({ where: { email } }))
            throw new common_1.ConflictException("Email already registered");
        let admin;
        try {
            const passwordHash = await bcryptjs_1.default.hash(dto.password, 12);
            admin = await (0, uid_1.withUidRetry)(() => this.prisma.admin.create({
                data: {
                    uid: (0, uid_1.createUid)(),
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
            }));
        }
        catch (error) {
            if (typeof error === "object" &&
                error !== null &&
                "code" in error &&
                error.code === "P2002" &&
                !(0, uid_1.isUidCollision)(error)) {
                throw new common_1.ConflictException("Email already registered");
            }
            throw error;
        }
        return (0, api_response_1.apiSuccess)(admin, "Admin created");
    }
    async refresh(request, response) {
        const token = this.readCookie(request, REFRESH_COOKIE);
        if (!token)
            throw new common_1.UnauthorizedException("Refresh token required");
        const current = await this.prisma.admin_session.findFirst({
            where: { refresh_token_hash: hash(token) },
            include: { platform_admin: true },
        });
        if (current?.revoked_at && current.replaced_by_session_uid) {
            await this.prisma.admin_session.updateMany({
                where: { family_uid: current.family_uid, revoked_at: null },
                data: { revoked_at: new Date() },
            });
            throw new common_1.UnauthorizedException("Invalid or expired session");
        }
        if (!current ||
            current.revoked_at ||
            current.expires_at <= new Date() ||
            current.platform_admin.status !== "ACTIVE" ||
            current.platform_admin.deleted_at)
            throw new common_1.UnauthorizedException("Invalid or expired session");
        this.secret();
        const nextToken = (0, crypto_1.randomBytes)(48).toString("base64url");
        const next = await (0, uid_1.withUidRetry)(() => this.prisma.$transaction(async (tx) => {
            const updated = await tx.admin_session.updateMany({
                where: { uid: current.uid, revoked_at: null },
                data: { revoked_at: new Date() },
            });
            if (updated.count !== 1)
                throw new common_1.UnauthorizedException("Session already refreshed");
            const created = await tx.admin_session.create({
                data: {
                    uid: (0, uid_1.createUid)(),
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
        }));
        this.setCookies(response, current.platform_admin_uid, next.uid, nextToken);
        return (0, api_response_1.apiSuccess)(undefined, "Session refreshed");
    }
    async logout(request, response) {
        const token = this.readCookie(request, REFRESH_COOKIE);
        if (token)
            await this.prisma.admin_session.updateMany({
                where: { refresh_token_hash: hash(token), revoked_at: null },
                data: { revoked_at: new Date() },
            });
        this.clearCookies(response);
        return (0, api_response_1.apiSuccess)(undefined, "Logged out");
    }
    async loginAttempts(actor) {
        if (actor.type !== "SUPER_ADMIN")
            throw new common_1.ForbiddenException("Super admin access required");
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
        return (0, api_response_1.apiSuccess)(attempts);
    }
    async listAdmins(actor) {
        if (actor.type !== "SUPER_ADMIN")
            throw new common_1.ForbiddenException("Super admin access required");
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
    async updateAdmin(uid, dto, actor) {
        if (actor.type !== "SUPER_ADMIN")
            throw new common_1.ForbiddenException("Super admin access required");
        const admin = await this.prisma.admin.findUnique({ where: { uid } });
        if (!admin || admin.deleted_at || admin.type !== "ADMIN")
            throw new common_1.NotFoundException("Admin not found");
        if (dto.password && Buffer.byteLength(dto.password, "utf8") > 72)
            throw new common_1.HttpException("Password must be at most 72 UTF-8 bytes", 400);
        const data = {
            ...(dto.name === undefined ? {} : { name: dto.name }),
            ...(dto.email === undefined
                ? {}
                : { email: dto.email.trim().toLowerCase() }),
            ...(dto.password === undefined
                ? {}
                : { password_hash: await bcryptjs_1.default.hash(dto.password, 10) }),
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
        }
        catch (error) {
            if (typeof error === "object" &&
                error !== null &&
                "code" in error &&
                error.code === "P2002") {
                throw new common_1.ConflictException("Email already registered");
            }
            throw error;
        }
    }
    async deleteAdmin(uid, actor) {
        if (actor.type !== "SUPER_ADMIN")
            throw new common_1.ForbiddenException("Super admin access required");
        const admin = await this.prisma.admin.findUnique({ where: { uid } });
        if (!admin || admin.deleted_at || admin.type !== "ADMIN")
            throw new common_1.NotFoundException("Admin not found");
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
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        config_1.ConfigService])
], AuthService);
