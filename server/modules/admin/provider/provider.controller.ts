import {
  Body,
  Controller,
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
  ApiExtraModels,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { ApiExceptionFilter } from "../../../common/api-exception.filter";
import { apiSuccess } from "../../../common/helper/api-response";
import { AdminAuthGuard, type AdminRequest } from "../auth/auth.guard";
import { ErrorResponseDto } from "../auth/dto/auth-response.dto";
import { SameOriginGuard } from "../auth/same-origin.guard";
import { SuperAdminGuard } from "../pharmacy/super-admin.guard";
import {
  CreateProviderInvitationDto,
  ProviderInvitationListQueryDto,
  ProviderInvitationListResponseDto,
  ProviderInvitationSingleResponseDto,
  ProviderInvitationUidParamDto,
} from "./dto/provider.dto";
import { ProviderService } from "./provider.service";

@ApiExtraModels(
  ProviderInvitationSingleResponseDto,
  ProviderInvitationListResponseDto,
)
@ApiTags("Platform admin providers")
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
@Controller("api/admin/providers")
export class ProviderController {
  constructor(private readonly service: ProviderService) {}

  @Post("invitations")
  @ApiOperation({
    summary:
      "Create a provider invitation and enqueue notification, job, and delivery attempt records",
  })
  @ApiCreatedResponse({ type: ProviderInvitationSingleResponseDto })
  @ApiResponse({
    status: 409,
    type: ErrorResponseDto,
    description: "A pending invitation already exists for this email address",
  })
  async createInvitation(
    @Body() dto: CreateProviderInvitationDto,
    @Req() request: AdminRequest,
  ) {
    return apiSuccess(
      await this.service.createInvitation(dto, request.admin),
      "Provider invitation created successfully",
    );
  }

  @Get("invitations")
  @ApiOperation({
    summary:
      "List provider invitations with pagination, filters, and notification delivery status",
  })
  @ApiResponse({ status: 200, type: ProviderInvitationListResponseDto })
  async listInvitations(@Query() query: ProviderInvitationListQueryDto) {
    return apiSuccess(await this.service.listInvitations(query));
  }

  @Get("invitations/:uid")
  @ApiOperation({
    summary: "Get a provider invitation by UID with its notification records",
  })
  @ApiResponse({ status: 200, type: ProviderInvitationSingleResponseDto })
  async getInvitation(@Param() params: ProviderInvitationUidParamDto) {
    return apiSuccess(await this.service.getInvitation(params.uid));
  }

  @Post("invitations/:uid/resend")
  @ApiOperation({
    summary:
      "Rotate invitation token hash, increment generation, and enqueue new notifications",
  })
  @ApiResponse({ status: 200, type: ProviderInvitationSingleResponseDto })
  async resendInvitation(
    @Param() params: ProviderInvitationUidParamDto,
    @Req() request: AdminRequest,
  ) {
    return apiSuccess(
      await this.service.resendInvitation(params.uid, request.admin),
      "Provider invitation resent successfully",
    );
  }

  @Patch("invitations/:uid/revoke")
  @ApiOperation({
    summary: "Revoke a pending provider invitation and cancel pending jobs",
  })
  @ApiResponse({ status: 200, type: ProviderInvitationSingleResponseDto })
  async revokeInvitation(
    @Param() params: ProviderInvitationUidParamDto,
    @Req() request: AdminRequest,
  ) {
    return apiSuccess(
      await this.service.revokeInvitation(params.uid, request.admin),
      "Provider invitation revoked successfully",
    );
  }
}
