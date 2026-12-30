import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { PrismaModule } from "../../prisma/prisma.module";
import { ProviderController } from "./provider.controller";
import { ProviderService } from "./provider.service";

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [ProviderController],
  providers: [ProviderService],
})
export class ProviderModule {}
