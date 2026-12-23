import {
  Body,
  Controller,
  Get,
  Post,
  Query,
  Req,
  UseFilters,
  UseGuards,
} from "@nestjs/common";
import {
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from "@nestjs/swagger";
import { ApiExceptionFilter } from "../../../common/api-exception.filter";
import { apiSuccess } from "../../../common/helper/api-response";
import { AdminAuthGuard, type AdminRequest } from "../auth/auth.guard";
import { SameOriginGuard } from "../auth/same-origin.guard";
import { SuperAdminGuard } from "../pharmacy/super-admin.guard";
import { ListProgramsQueryDto } from "./dto/list-programs-query.dto";
import { ProgramService } from "./program.service";
import { CreateProgramDto } from "./dto/create-program.dto";

@ApiTags("Platform admin programs")
@ApiCookieAuth("platform_admin_access")
@UseFilters(ApiExceptionFilter)
@UseGuards(SameOriginGuard, AdminAuthGuard, SuperAdminGuard)
@Controller("api/admin/programs")
export class ProgramController {
  constructor(private readonly programService: ProgramService) {}

  @Get("categories")
  @ApiOperation({ summary: "List active categories for platform programs" })
  @ApiOkResponse({ description: "Program categories retrieved." })
  async listCategories() {
    return apiSuccess(
      await this.programService.listCategories(),
      "Program categories retrieved successfully",
    );
  }

  @Post()
  @ApiOperation({ summary: "Create a platform-owned draft program" })
  @ApiCreatedResponse({ description: "Draft program and version created." })
  async createProgram(
    @Body() dto: CreateProgramDto,
    @Req() request: AdminRequest,
  ) {
    return apiSuccess(
      await this.programService.createProgram(dto, request.admin),
      "Program draft created successfully",
    );
  }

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
