import {
  Controller,
  Get,
  Param,
  Query,
  UseFilters,
  UseGuards,
} from "@nestjs/common";
import {
  ApiCookieAuth,
  ApiExtraModels,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { ApiExceptionFilter } from "../../../common/api-exception.filter";
import { apiSuccess } from "../../../common/helper/api-response";
import { AdminAuthGuard } from "../auth/auth.guard";
import { ErrorResponseDto } from "../auth/dto/auth-response.dto";
import { SameOriginGuard } from "../auth/same-origin.guard";
import {
  OrganizationUserListQueryDto,
  OrganizationUserOrganizationParamDto,
  OrganizationUserResponseDto,
} from "./dto/organizationUser.dto";
import { OrganizationUserGuard } from "./organizationUser.guard";
import { OrganizationUserService } from "./organizationUser.service";

@ApiExtraModels(OrganizationUserResponseDto)
@ApiTags("Platform admin organization users")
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
@UseGuards(SameOriginGuard, AdminAuthGuard, OrganizationUserGuard)
@Controller("api/admin/organization-users")
export class OrganizationUserController {
  constructor(private readonly service: OrganizationUserService) {}

  @Get()
  @ApiOperation({
    summary: "List organization users with pagination and filters",
  })
  @ApiResponse({ status: 200, type: OrganizationUserResponseDto })
  async list(@Query() query: OrganizationUserListQueryDto) {
    return apiSuccess(await this.service.list(query));
  }

  @Get("by-organization/:organizationUid")
  @ApiOperation({
    summary: "List users associated with an organization",
  })
  @ApiResponse({ status: 200, type: OrganizationUserResponseDto })
  async listByOrganization(
    @Param() params: OrganizationUserOrganizationParamDto,
    @Query() query: OrganizationUserListQueryDto,
  ) {
    return apiSuccess(await this.service.list(query, params.organizationUid));
  }
}
