import { Module } from "@nestjs/common";
import { PrismaModule } from "../../prisma/prisma.module";
import { FormsController } from "./forms.controller";
import { IntakeFormsController } from "./intake-forms.controller";
import { FormsService } from "./forms.service";

@Module({
  imports: [PrismaModule],
  controllers: [FormsController, IntakeFormsController],
  providers: [FormsService],
  exports: [FormsService],
})
export class FormsModule {}
