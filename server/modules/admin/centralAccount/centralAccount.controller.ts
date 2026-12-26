import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Query,
  UseFilters,
  UseGuards,
} from "@nestjs/common";
import {
  ApiCookieAuth,
  ApiExtraModels,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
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
  CentralAccountUidParamsDto,
  UpdateCentralAccountStatusDto,
  UpdateCentralAccountStatusResponseDto,
} from "./dto/centralAccount.dto";
import { CentralAccountGuard } from "./centralAccount.guard";
import { CentralAccountService } from "./centralAccount.service";

@ApiExtraModels(
  CentralAccountResponseDto,
  UpdateCentralAccountStatusResponseDto,
)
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

  @Patch(":uid/status")
  @ApiOperation({ summary: "Update central account status" })
  @ApiParam({ name: "uid", description: "Central account UID" })
  @ApiOkResponse({ type: UpdateCentralAccountStatusResponseDto })
  async updateStatus(
    @Param() params: CentralAccountUidParamsDto,
    @Body() dto: UpdateCentralAccountStatusDto,
  ) {
    return apiSuccess(
      await this.service.updateStatus(params.uid, dto.status),
      "Central account status updated successfully",
    );
  }
}
