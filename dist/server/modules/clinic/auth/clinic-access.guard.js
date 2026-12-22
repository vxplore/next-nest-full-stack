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
exports.ClinicAccessGuard = void 0;
const common_1 = require("@nestjs/common");
const clinic_auth_service_1 = require("./clinic-auth.service");
const ACCESS_COOKIE = "clinic_access_token";
let ClinicAccessGuard = class ClinicAccessGuard {
    constructor(authService) {
        this.authService = authService;
    }
    async canActivate(context) {
        const request = context.switchToHttp().getRequest();
        const path = request.path.replace(/\/+$/, "") || "/";
        if (!path.startsWith("/api/clinic/") && path !== "/api/clinic") {
            return true;
        }
        if (path === "/api/clinic/onboarding" ||
            path.startsWith("/api/clinic/onboarding/")) {
            return true;
        }
        const token = this.authService.readCookie(request, ACCESS_COOKIE);
        if (!token)
            throw new common_1.UnauthorizedException("Authentication required");
        const user = await this.authService.authenticateAccess(token);
        request.clinicUser = {
            uid: user.uid,
            centralAccountUid: user.centralAccountUid,
            organizationUid: user.organizationUid,
            centerUid: user.centerUid,
            role: user.role,
        };
        return true;
    }
};
exports.ClinicAccessGuard = ClinicAccessGuard;
exports.ClinicAccessGuard = ClinicAccessGuard = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [clinic_auth_service_1.ClinicAuthService])
], ClinicAccessGuard);
