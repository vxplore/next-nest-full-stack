import {
  Body,
  Controller,
  Param,
  Patch,
  Post,
  Req,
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
import { ApiExceptionFilter } from "../../../common/api-exception.filter";
import { apiSuccess } from "../../../common/helper/api-response";
import { AdminAuthGuard, type AdminRequest } from "../auth/auth.guard";
import { ErrorResponseDto } from "../auth/dto/auth-response.dto";
import { SameOriginGuard } from "../auth/same-origin.guard";
import { SuperAdminGuard } from "../pharmacy/super-admin.guard";
import { ClinicService } from "./clinic.service";
import {
  CreateClinicBasicsDto,
  CreateClinicBasicsResponseDto,
  SaveClinicServiceModelDto,
  SaveClinicServiceModelResponseDto,
} from "./dto/create-clinic.dto";

@ApiExtraModels(
  CreateClinicBasicsResponseDto,
  SaveClinicServiceModelResponseDto,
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
  constructor(private readonly service: ClinicService) {}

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
}
