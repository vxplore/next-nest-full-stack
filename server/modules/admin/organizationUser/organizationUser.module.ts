import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { PrismaModule } from "../../prisma/prisma.module";
import { OrganizationUserController } from "./organizationUser.controller";
import { OrganizationUserGuard } from "./organizationUser.guard";
import { OrganizationUserService } from "./organizationUser.service";

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [OrganizationUserController],
  providers: [OrganizationUserService, OrganizationUserGuard],
})
export class OrganizationUserModule {}
