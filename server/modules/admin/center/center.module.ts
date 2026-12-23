import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { PrismaModule } from "../../prisma/prisma.module";
import { CenterController } from "./center.controller";
import { CenterGuard } from "./center.guard";
import { CenterService } from "./center.service";

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [CenterController],
  providers: [CenterService, CenterGuard],
})
export class CenterModule {}
