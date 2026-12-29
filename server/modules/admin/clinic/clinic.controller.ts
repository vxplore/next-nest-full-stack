import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Req,
  Res,
  UseFilters,
  UseGuards,
} from "@nestjs/common";
import {
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiExtraModels,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { type Response } from "express";
import { ApiExceptionFilter } from "../../../common/api-exception.filter";
import { apiSuccess } from "../../../common/helper/api-response";
import { ClinicAuthService } from "../../clinic/auth/clinic-auth.service";
import { AdminAuthGuard, type AdminRequest } from "../auth/auth.guard";
import { ErrorResponseDto } from "../auth/dto/auth-response.dto";
import { SameOriginGuard } from "../auth/same-origin.guard";
import { SuperAdminGuard } from "../pharmacy/super-admin.guard";
import { ClinicService } from "./clinic.service";
import {
  CheckClinicIdentifierParamsDto,
  CheckClinicIdentifierResponseDto,
  CreateClinicBasicsDto,
  CreateClinicBasicsResponseDto,
  SaveClinicServiceModelDto,
  SaveClinicServiceModelResponseDto,
} from "./dto/create-clinic.dto";

@ApiExtraModels(
  CreateClinicBasicsResponseDto,
  SaveClinicServiceModelResponseDto,
  CheckClinicIdentifierResponseDto,
)
@ApiTags("Platform admin clinics")
@ApiCookieAuth("platform_admin_access")
@ApiResponse({
  status: 401,
  type: ErrorResponseDto,
  description: "Authentication required",
})
@ApiResponse({
  status: 403,
  type: ErrorResponseDto,
  description: "Super admin required",
})
@UseFilters(ApiExceptionFilter)
@UseGuards(SameOriginGuard, AdminAuthGuard, SuperAdminGuard)
@Controller("api/admin/clinics")
export class ClinicController {
  constructor(
    private readonly service: ClinicService,
    private readonly clinicAuthService: ClinicAuthService,
  ) {}

  @Post(":centerUid/access")
  @HttpCode(200)
  @ApiOperation({
    summary: "Issue clinic portal access and refresh tokens for a super admin",
  })
  @ApiParam({ name: "centerUid", description: "Center UID" })
  @ApiOkResponse({ description: "Clinic access cookies were set." })
  async accessCenter(
    @Param("centerUid") centerUid: string,
    @Req() request: AdminRequest,
    @Res({ passthrough: true }) response: Response,
  ) {
    return this.clinicAuthService.accessCenterAsSuperAdmin(
      centerUid,
      request.admin.uid,
      response,
    );
  }

  @Post()
  @ApiOperation({ summary: "Create clinic basics across tenant tables" })
  @ApiCreatedResponse({ type: CreateClinicBasicsResponseDto })
  async createBasics(
    @Body() dto: CreateClinicBasicsDto,
    @Req() request: AdminRequest,
  ) {
    return apiSuccess(
      await this.service.createBasics(dto, request.admin.uid),
      "Clinic basics saved successfully",
    );
  }

  @Patch(":centerUid/service-model")
  @ApiOperation({ summary: "Save draft service model for a clinic center" })
  @ApiParam({ name: "centerUid", description: "Center UID" })
  @ApiOkResponse({ type: SaveClinicServiceModelResponseDto })
  async saveServiceModel(
    @Param("centerUid") centerUid: string,
    @Body() dto: SaveClinicServiceModelDto,
    @Req() request: AdminRequest,
  ) {
    return apiSuccess(
      await this.service.saveServiceModel(centerUid, dto, request.admin.uid),
      "Clinic service model saved successfully",
    );
  }

  // Check identifier

  @Get("check-identity/:identifier")
  @ApiOperation({
    summary: "Check clinic identifier availability",
    description: "Checks whether the given clinic identifier already exists.",
  })
  @ApiParam({
    name: "identifier",
    description: "Clinic identifier to check",
    example: "CLINIC001",
  })
  @ApiOkResponse({
    description: "Identifier availability checked successfully",
    type: CheckClinicIdentifierResponseDto,
  })
  async checkClinicIdentifier(@Param() params: CheckClinicIdentifierParamsDto) {
    const result = await this.service.checkClinicIdentifier(params.identifier);
    return apiSuccess(
      result,
      result.available
        ? "Identifier is available"
        : "Identifier is already in use",
    );
  }
}
