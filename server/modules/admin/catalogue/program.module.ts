import { Module } from "@nestjs/common";
import { PrismaModule } from "../../prisma/prisma.module";
import { AuthModule } from "../auth/auth.module";
import { ProgramController } from "./program.controller";
import { ProgramService } from "./program.service";
import { SuperAdminGuard } from "../pharmacy/super-admin.guard";

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [ProgramController],
  providers: [ProgramService, SuperAdminGuard],
})
export class ProgramModule {}
