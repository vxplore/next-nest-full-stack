"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CentralAccountModule = void 0;
const common_1 = require("@nestjs/common");
const auth_module_1 = require("../auth/auth.module");
const auth_guard_1 = require("../auth/auth.guard");
const same_origin_guard_1 = require("../auth/same-origin.guard");
const prisma_module_1 = require("../../prisma/prisma.module");
const centralAccount_controller_1 = require("./centralAccount.controller");
const centralAccount_guard_1 = require("./centralAccount.guard");
const centralAccount_service_1 = require("./centralAccount.service");
let CentralAccountModule = class CentralAccountModule {
};
exports.CentralAccountModule = CentralAccountModule;
exports.CentralAccountModule = CentralAccountModule = __decorate([
    (0, common_1.Module)({
        imports: [auth_module_1.AuthModule, prisma_module_1.PrismaModule],
        controllers: [centralAccount_controller_1.CentralAccountController],
        providers: [
            centralAccount_service_1.CentralAccountService,
            centralAccount_guard_1.CentralAccountGuard,
            auth_guard_1.AdminAuthGuard,
            same_origin_guard_1.SameOriginGuard,
        ],
    })
], CentralAccountModule);
