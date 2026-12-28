import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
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
import { CreateProgramCategoryDto } from "./dto/create-program-category.dto";
import { CreateProgramDto } from "./dto/create-program.dto";
import { UpdateProgramCategoryDto } from "./dto/update-program-category.dto";
import { UpdateProgramDto } from "./dto/update-program.dto";
import { UpdateProgramStatusDto } from "./dto/update-program-status.dto";
import { ProgramService } from "./program.service";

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

  @Get("categories/all")
  @ApiOperation({ summary: "List all program categories for management" })
  @ApiOkResponse({ description: "Program categories retrieved." })
  async listAllCategories() {
    return apiSuccess(
      await this.programService.listAllCategories(),
      "Program categories retrieved successfully",
    );
  }

  @Post("categories")
  @ApiOperation({ summary: "Create a program category" })
  @ApiCreatedResponse({ description: "Program category created." })
  async createCategory(
    @Body() dto: CreateProgramCategoryDto,
    @Req() request: AdminRequest,
  ) {
    return apiSuccess(
      await this.programService.createCategory(dto, request.admin),
      "Program category created successfully",
    );
  }

  @Patch("categories/:uid")
  @ApiOperation({ summary: "Update a program category" })
  @ApiOkResponse({ description: "Program category updated." })
  async updateCategory(
    @Param("uid") uid: string,
    @Body() dto: UpdateProgramCategoryDto,
    @Req() request: AdminRequest,
  ) {
    return apiSuccess(
      await this.programService.updateCategory(uid, dto, request.admin),
      "Program category updated successfully",
    );
  }

  @Delete("categories/:uid")
  @ApiOperation({ summary: "Deactivate a program category" })
  @ApiOkResponse({ description: "Program category deactivated." })
  async deleteCategory(
    @Param("uid") uid: string,
    @Req() request: AdminRequest,
  ) {
    return apiSuccess(
      await this.programService.deleteCategory(uid, request.admin),
      "Program category deactivated successfully",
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

  @Patch(":uid")
  @ApiOperation({ summary: "Update a platform-owned program" })
  @ApiOkResponse({ description: "Program updated." })
  async updateProgram(
    @Param("uid") uid: string,
    @Body() dto: UpdateProgramDto,
    @Req() request: AdminRequest,
  ) {
    return apiSuccess(
      await this.programService.updateProgram(uid, dto, request.admin),
      "Program updated successfully",
    );
  }

  @Patch(":uid/status")
  @ApiOperation({ summary: "Update a platform-owned program status" })
  @ApiOkResponse({ description: "Program status updated." })
  async updateProgramStatus(
    @Param("uid") uid: string,
    @Body() dto: UpdateProgramStatusDto,
    @Req() request: AdminRequest,
  ) {
    return apiSuccess(
      await this.programService.updateProgramStatus(uid, dto, request.admin),
      "Program status updated successfully",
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
