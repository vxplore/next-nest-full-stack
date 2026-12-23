import {
  Body,
  Controller,
  Get,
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
import {
  CenterListQueryDto,
  CenterCreateResponseDto,
  CenterRecordDto,
  CenterResponseDto,
  CreateCenterDto,
} from "./dto/center.dto";
import { CenterGuard } from "./center.guard";
import { CenterService } from "./center.service";

@ApiExtraModels(CenterCreateResponseDto, CenterResponseDto)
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

  @Post()
  @ApiOperation({ summary: "Create a pending clinic center" })
  @ApiCreatedResponse({ type: CenterCreateResponseDto })
  async create(@Body() dto: CreateCenterDto, @Req() request: AdminRequest) {
    return apiSuccess(
      await this.service.create(dto, request.admin.uid),
      "Clinic created successfully",
    );
  }

  @Get()
  @ApiOperation({ summary: "List centers with pagination and filters" })
  @ApiResponse({ status: 200, type: CenterResponseDto })
  async list(@Query() query: CenterListQueryDto) {
    return apiSuccess(await this.service.list(query));
  }
}
