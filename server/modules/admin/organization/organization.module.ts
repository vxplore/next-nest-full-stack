import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { PrismaModule } from "../../prisma/prisma.module";
import { OrganizationController } from "./organization.controller";
import { OrganizationGuard } from "./organization.guard";
import { OrganizationService } from "./organization.service";

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [OrganizationController],
  providers: [OrganizationService, OrganizationGuard],
})
export class OrganizationModule {}
