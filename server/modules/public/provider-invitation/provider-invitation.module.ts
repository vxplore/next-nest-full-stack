import { Module } from "@nestjs/common";
import { ProviderModule } from "../../admin/provider/provider.module";
import { PublicProviderInvitationController } from "./provider-invitation.controller";

@Module({
  imports: [ProviderModule],
  controllers: [PublicProviderInvitationController],
})
export class PublicProviderInvitationModule {}
