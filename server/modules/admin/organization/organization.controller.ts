import { Controller, Get, Query, UseFilters, UseGuards } from "@nestjs/common";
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
  OrganizationListQueryDto,
  OrganizationOptionsQueryDto,
  OrganizationOptionsResponseDto,
  OrganizationResponseDto,
} from "./dto/organization.dto";
import { OrganizationGuard } from "./organization.guard";
import { OrganizationService } from "./organization.service";

@ApiExtraModels(OrganizationResponseDto, OrganizationOptionsResponseDto)
@ApiTags("Platform admin organizations")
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
@UseGuards(SameOriginGuard, AdminAuthGuard, OrganizationGuard)
@Controller("api/admin/organizations")
export class OrganizationController {
  constructor(private readonly service: OrganizationService) {}

  @Get()
  @ApiOperation({ summary: "List organizations with pagination and filters" })
  @ApiResponse({ status: 200, type: OrganizationResponseDto })
  async list(@Query() query: OrganizationListQueryDto) {
    return apiSuccess(await this.service.list(query));
  }

  @Get("options")
  @ApiOperation({
    summary:
      "List organization UID and name options with pagination and search",
  })
  @ApiResponse({ status: 200, type: OrganizationOptionsResponseDto })
  async listOptions(@Query() query: OrganizationOptionsQueryDto) {
    return apiSuccess(await this.service.listOptions(query));
  }
}
