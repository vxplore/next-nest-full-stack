import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { AdminAuthGuard } from "../auth/auth.guard";
import { SameOriginGuard } from "../auth/same-origin.guard";
import { PrismaModule } from "../../prisma/prisma.module";
import { CentralAccountController } from "./centralAccount.controller";
import { CentralAccountGuard } from "./centralAccount.guard";
import { CentralAccountService } from "./centralAccount.service";

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [CentralAccountController],
  providers: [
    CentralAccountService,
    CentralAccountGuard,
    AdminAuthGuard,
    SameOriginGuard,
  ],
})
export class CentralAccountModule {}
