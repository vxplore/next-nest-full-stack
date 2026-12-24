import { Module } from "@nestjs/common";
import { PrismaModule } from "../../prisma/prisma.module";
import { CountryDetailsController } from "./countryDetails.controller";
import { CountryDetailsService } from "./countryDetails.service";

@Module({
  imports: [PrismaModule],
  controllers: [CountryDetailsController],
  providers: [CountryDetailsService],
})
export class CountryDetailsModule {}
