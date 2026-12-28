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
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { ApiExceptionFilter } from "../../../common/api-exception.filter";
import { apiSuccess } from "../../../common/helper/api-response";
import { AdminAuthGuard, type AdminRequest } from "../auth/auth.guard";
import { SameOriginGuard } from "../auth/same-origin.guard";
import { SuperAdminGuard } from "../pharmacy/super-admin.guard";
import {
  CreateMasterQualificationDto,
  CreateMasterSpecialtyDto,
  ListMasterDataQueryDto,
  MasterDataUidParamDto,
  MasterQualificationListResponseDto,
  MasterQualificationResponseDto,
  MasterSpecialtyListResponseDto,
  MasterSpecialtyResponseDto,
  UpdateMasterQualificationDto,
  UpdateMasterSpecialtyDto,
} from "./dto/master-data.dto";
import { MasterDataService } from "./master.service";

@ApiTags("Platform admin master data")
@ApiCookieAuth("platform_admin_access")
@ApiResponse({ status: 401, description: "Authentication required." })
@ApiForbiddenResponse({ description: "Super admin access required." })
@UseFilters(ApiExceptionFilter)
@UseGuards(SameOriginGuard, AdminAuthGuard, SuperAdminGuard)
@Controller("api/admin/master-data")
export class MasterDataController {
  constructor(private readonly masterDataService: MasterDataService) {}

  @Get("qualifications")
  @ApiOperation({ summary: "List master qualifications" })
  @ApiOkResponse({ type: MasterQualificationListResponseDto })
  async listQualifications(@Query() query: ListMasterDataQueryDto) {
    return apiSuccess(
      await this.masterDataService.listQualifications(query),
      "Qualifications retrieved successfully",
    );
  }

  @Get("qualifications/:uid")
  @ApiOperation({ summary: "Get a master qualification by UID" })
  @ApiParam({ name: "uid", type: String })
  @ApiOkResponse({ type: MasterQualificationResponseDto })
  @ApiNotFoundResponse({ description: "Qualification not found." })
  async getQualification(@Param() params: MasterDataUidParamDto) {
    return apiSuccess(
      await this.masterDataService.getQualification(params.uid),
      "Qualification retrieved successfully",
    );
  }

  @Post("qualifications")
  @ApiOperation({ summary: "Create a master qualification" })
  @ApiCreatedResponse({ type: MasterQualificationResponseDto })
  async createQualification(
    @Body() dto: CreateMasterQualificationDto,
    @Req() request: AdminRequest,
  ) {
    return apiSuccess(
      await this.masterDataService.createQualification(dto, request.admin),
      "Qualification created successfully",
    );
  }

  @Patch("qualifications/:uid")
  @ApiOperation({ summary: "Update a master qualification" })
  @ApiParam({ name: "uid", type: String })
  @ApiOkResponse({ type: MasterQualificationResponseDto })
  @ApiNotFoundResponse({ description: "Qualification not found." })
  async updateQualification(
    @Param() params: MasterDataUidParamDto,
    @Body() dto: UpdateMasterQualificationDto,
    @Req() request: AdminRequest,
  ) {
    return apiSuccess(
      await this.masterDataService.updateQualification(
        params.uid,
        dto,
        request.admin,
      ),
      "Qualification updated successfully",
    );
  }

  @Delete("qualifications/:uid")
  @ApiOperation({ summary: "Deactivate a master qualification" })
  @ApiParam({ name: "uid", type: String })
  @ApiOkResponse({ type: MasterQualificationResponseDto })
  @ApiNotFoundResponse({ description: "Qualification not found." })
  async deleteQualification(
    @Param() params: MasterDataUidParamDto,
    @Req() request: AdminRequest,
  ) {
    return apiSuccess(
      await this.masterDataService.deleteQualification(
        params.uid,
        request.admin,
      ),
      "Qualification deactivated successfully",
    );
  }

  @Get("specialties") 
  @ApiOperation({ summary: "List master specialties" })
  @ApiOkResponse({ type: MasterSpecialtyListResponseDto })
  async listSpecialties(@Query() query: ListMasterDataQueryDto) {
    return apiSuccess(
      await this.masterDataService.listSpecialties(query),
      "Specialties retrieved successfully",
    );
  }

  @Get("specialties/:uid")
  @ApiOperation({ summary: "Get a master specialty by UID" })
  @ApiParam({ name: "uid", type: String })
  @ApiOkResponse({ type: MasterSpecialtyResponseDto })
  @ApiNotFoundResponse({ description: "Specialty not found." })
  async getSpecialty(@Param() params: MasterDataUidParamDto) {
    return apiSuccess(
      await this.masterDataService.getSpecialty(params.uid),
      "Specialty retrieved successfully",
    );
  }

  @Post("specialties")
  @ApiOperation({ summary: "Create a master specialty" })
  @ApiCreatedResponse({ type: MasterSpecialtyResponseDto })
  async createSpecialty(
    @Body() dto: CreateMasterSpecialtyDto,
    @Req() request: AdminRequest,
  ) {
    return apiSuccess(
      await this.masterDataService.createSpecialty(dto, request.admin),
      "Specialty created successfully",
    );
  }

  @Patch("specialties/:uid")
  @ApiOperation({ summary: "Update a master specialty" })
  @ApiParam({ name: "uid", type: String })
  @ApiOkResponse({ type: MasterSpecialtyResponseDto })
  @ApiNotFoundResponse({ description: "Specialty not found." })
  async updateSpecialty(
    @Param() params: MasterDataUidParamDto,
    @Body() dto: UpdateMasterSpecialtyDto,
    @Req() request: AdminRequest,
  ) {
    return apiSuccess(
      await this.masterDataService.updateSpecialty(
        params.uid,
        dto,
        request.admin,
      ),
      "Specialty updated successfully",
    );
  }

  @Delete("specialties/:uid")
  @ApiOperation({ summary: "Deactivate a master specialty" })
  @ApiParam({ name: "uid", type: String })
  @ApiOkResponse({ type: MasterSpecialtyResponseDto })
  @ApiNotFoundResponse({ description: "Specialty not found." })
  async deleteSpecialty(
    @Param() params: MasterDataUidParamDto,
    @Req() request: AdminRequest,
  ) {
    return apiSuccess(
      await this.masterDataService.deleteSpecialty(params.uid, request.admin),
      "Specialty deactivated successfully",
    );
  }
}
