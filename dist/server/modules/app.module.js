"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppModule = void 0;
const common_1 = require("@nestjs/common");
// import { TasksModule } from "./tasks/tasks.module";
const next_module_1 = require("./next/next.module");
const logger_middleware_1 = require("../common/logger.middleware");
const config_1 = require("@nestjs/config");
const prisma_module_1 = require("./prisma/prisma.module");
const auth_module_1 = require("./admin/auth/auth.module");
const clinic_module_1 = require("./clinic/clinic.module");
const pharmacy_module_1 = require("./admin/pharmacy/pharmacy.module");
const centralAccount_module_1 = require("./admin/centralAccount/centralAccount.module");
const center_module_1 = require("./admin/center/center.module");
const organization_module_1 = require("./admin/organization/organization.module");
const organizationUser_module_1 = require("./admin/organizationUser/organizationUser.module");
const clinic_auth_module_1 = require("./clinic/auth/clinic-auth.module");
let AppModule = class AppModule {
    configure(consumer) {
        consumer.apply(logger_middleware_1.LoggerMiddleware).forRoutes("api/*");
    }
};
exports.AppModule = AppModule;
exports.AppModule = AppModule = __decorate([
    (0, common_1.Module)({
        imports: [
            config_1.ConfigModule.forRoot({
                isGlobal: true,
                envFilePath: ".env.server",
            }),
            prisma_module_1.PrismaModule,
            // TasksModule,
            auth_module_1.AuthModule,
            clinic_auth_module_1.ClinicAuthModule,
            clinic_module_1.ClinicModule,
            pharmacy_module_1.PharmacyModule,
            centralAccount_module_1.CentralAccountModule,
            center_module_1.CenterModule,
            organization_module_1.OrganizationModule,
            organizationUser_module_1.OrganizationUserModule,
            next_module_1.NextModule,
        ],
    })
], AppModule);
