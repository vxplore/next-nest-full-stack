import { Controller, Get, Query, UseFilters, UseGuards } from "@nestjs/common";
import {
  ApiCookieAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from "@nestjs/swagger";
import { ApiExceptionFilter } from "../../../common/api-exception.filter";
import { apiSuccess } from "../../../common/helper/api-response";
import { AdminAuthGuard } from "../auth/auth.guard";
import { SameOriginGuard } from "../auth/same-origin.guard";
import { SuperAdminGuard } from "../pharmacy/super-admin.guard";
import { ListProgramsQueryDto } from "./dto/list-programs-query.dto";
import { ProgramService } from "./program.service";

@ApiTags("Platform admin programs")
@ApiCookieAuth("platform_admin_access")
@UseFilters(ApiExceptionFilter)
@UseGuards(SameOriginGuard, AdminAuthGuard, SuperAdminGuard)
@Controller("api/admin/programs")
export class ProgramController {
  constructor(private readonly programService: ProgramService) {}

  @Get()
  @ApiOperation({ summary: "List platform-owned programs in the catalogue" })
  @ApiOkResponse({ description: "Program catalogue retrieved." })
  async listPrograms(@Query() query: ListProgramsQueryDto) {
    return apiSuccess(
      await this.programService.listPrograms(query),
      "Programs retrieved successfully",
    );
  }
}
