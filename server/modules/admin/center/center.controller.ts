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
import { CenterListQueryDto, CenterResponseDto } from "./dto/center.dto";
import { CenterGuard } from "./center.guard";
import { CenterService } from "./center.service";

@ApiExtraModels(CenterResponseDto)
@ApiTags("Platform admin centers")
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
@UseGuards(SameOriginGuard, AdminAuthGuard, CenterGuard)
@Controller("api/admin/centers")
export class CenterController {
  constructor(private readonly service: CenterService) {}

  @Get()
  @ApiOperation({ summary: "List centers with pagination and filters" })
  @ApiResponse({ status: 200, type: CenterResponseDto })
  async list(@Query() query: CenterListQueryDto) {
    return apiSuccess(await this.service.list(query));
  }
}
