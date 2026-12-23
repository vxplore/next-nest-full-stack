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
  CentralAccountListQueryDto,
  CentralAccountResponseDto,
} from "./dto/centralAccount.dto";
import { CentralAccountGuard } from "./centralAccount.guard";
import { CentralAccountService } from "./centralAccount.service";

@ApiExtraModels(CentralAccountResponseDto)
@ApiTags("Platform admin central accounts")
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
@UseGuards(SameOriginGuard, AdminAuthGuard, CentralAccountGuard)
@Controller("api/admin/central-accounts")
export class CentralAccountController {
  constructor(private readonly service: CentralAccountService) {}

  @Get()
  @ApiOperation({
    summary: "List central accounts with pagination and filters",
  })
  @ApiResponse({ status: 200, type: CentralAccountResponseDto })
  async list(@Query() query: CentralAccountListQueryDto) {
    return apiSuccess(await this.service.list(query));
  }
}
