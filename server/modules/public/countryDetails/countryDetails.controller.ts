import { Controller, Get, Param, UseFilters } from "@nestjs/common";
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from "@nestjs/swagger";
import { ApiExceptionFilter } from "../../../common/api-exception.filter";
import { apiSuccess } from "../../../common/helper/api-response";
import { CountryDetailsService } from "./countryDetails.service";

@ApiTags("Country details")
@UseFilters(ApiExceptionFilter)
@Controller("api/countries")
export class CountryDetailsController {
  constructor(private readonly service: CountryDetailsService) {}

  @Get()
  @ApiOperation({ summary: "List all active countries" })
  @ApiResponse({ status: 200, description: "Active countries" })
  async getAllCountries() {
    return apiSuccess(await this.service.getAllCountries());
  }

  @Get(":country/timezones")
  @ApiOperation({ summary: "List timezones for a selected country" })
  @ApiParam({
    name: "country",
    description: "Country UID or ISO country code",
    example: "US",
  })
  @ApiResponse({ status: 200, description: "Selected country and timezones" })
  @ApiResponse({ status: 404, description: "Country not found" })
  async getCountryTimezones(@Param("country") country: string) {
    return apiSuccess(await this.service.getCountryTimezones(country));
  }
}
