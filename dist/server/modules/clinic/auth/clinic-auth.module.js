"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ClinicAuthModule = void 0;
const common_1 = require("@nestjs/common");
const core_1 = require("@nestjs/core");
const prisma_module_1 = require("../../prisma/prisma.module");
const auth_module_1 = require("../../admin/auth/auth.module");
const clinic_access_guard_1 = require("./clinic-access.guard");
const clinic_auth_controller_1 = require("./clinic-auth.controller");
const clinic_auth_service_1 = require("./clinic-auth.service");
let ClinicAuthModule = class ClinicAuthModule {
};
exports.ClinicAuthModule = ClinicAuthModule;
exports.ClinicAuthModule = ClinicAuthModule = __decorate([
    (0, common_1.Module)({
        imports: [prisma_module_1.PrismaModule, auth_module_1.AuthModule],
        controllers: [clinic_auth_controller_1.ClinicAuthController],
        providers: [
            clinic_auth_service_1.ClinicAuthService,
            clinic_access_guard_1.ClinicAccessGuard,
            { provide: core_1.APP_GUARD, useExisting: clinic_access_guard_1.ClinicAccessGuard },
        ],
        exports: [clinic_auth_service_1.ClinicAuthService, clinic_access_guard_1.ClinicAccessGuard],
    })
], ClinicAuthModule);
