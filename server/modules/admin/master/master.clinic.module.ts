import { Module } from "@nestjs/common";
import { PrismaModule } from "../../prisma/prisma.module";
import { AuthModule } from "../auth/auth.module";
import { SuperAdminGuard } from "../pharmacy/super-admin.guard";
import { MasterDataController } from "./master.controller";
import { MasterDataService } from "./master.service";

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [MasterDataController],
  providers: [MasterDataService, SuperAdminGuard],
})
export class MasterDataModule {}
