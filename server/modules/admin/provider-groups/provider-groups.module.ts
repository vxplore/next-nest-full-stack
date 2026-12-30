import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { SuperAdminGuard } from "../pharmacy/super-admin.guard";
import { ProviderGroupsController } from "./provider-groups.controller";
import { ProviderGroupsService } from "./provider-groups.service";

@Module({
  imports: [AuthModule],
  controllers: [ProviderGroupsController],
  providers: [ProviderGroupsService, SuperAdminGuard],
})
export class ProviderGroupsModule {}
