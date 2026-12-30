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
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from "@nestjs/swagger";
import { ApiExceptionFilter } from "../../../common/api-exception.filter";
import { apiSuccess } from "../../../common/helper/api-response";
import { AdminAuthGuard, type AdminRequest } from "../auth/auth.guard";
import { SameOriginGuard } from "../auth/same-origin.guard";
import { SuperAdminGuard } from "../pharmacy/super-admin.guard";
import {
  CreateProviderGroupDto,
  ListProviderGroupsQueryDto,
  ProviderGroupListResponseDto,
  ProviderGroupRowDto,
  UpdateProviderGroupDto,
} from "./dtos/provider-groups.dto";
import { ProviderGroupsService } from "./provider-groups.service";

@ApiTags("Admin Provider Groups")
@ApiCookieAuth("admin_access_token")
@Controller("api/admin/provider-groups")
@UseFilters(ApiExceptionFilter)
@UseGuards(AdminAuthGuard, SameOriginGuard, SuperAdminGuard)
export class ProviderGroupsController {
  constructor(private readonly providerGroups: ProviderGroupsService) {}

  @Get()
  @ApiOperation({ summary: "List provider groups for platform admin" })
  @ApiOkResponse({ type: ProviderGroupListResponseDto })
  async list(@Query() query: ListProviderGroupsQueryDto) {
    return apiSuccess(await this.providerGroups.list(query));
  }

  @Get(":uid")
  @ApiOperation({ summary: "Get a provider group by UID" })
  @ApiOkResponse({ type: ProviderGroupRowDto })
  async getByUid(@Param("uid") uid: string) {
    return apiSuccess(await this.providerGroups.getByUid(uid));
  }

  @Post()
  @ApiOperation({ summary: "Create a provider group" })
  @ApiCreatedResponse({ type: ProviderGroupRowDto })
  async create(
    @Body() body: CreateProviderGroupDto,
    @Req() request: AdminRequest,
  ) {
    return apiSuccess(
      await this.providerGroups.create(body, request.admin!.uid),
      "Provider group created",
    );
  }

  @Patch(":uid")
  @ApiOperation({ summary: "Update a provider group" })
  @ApiOkResponse({ type: ProviderGroupRowDto })
  async update(
    @Param("uid") uid: string,
    @Body() body: UpdateProviderGroupDto,
    @Req() request: AdminRequest,
  ) {
    return apiSuccess(
      await this.providerGroups.update(uid, body, request.admin!.uid),
      "Provider group updated",
    );
  }

  @Delete(":uid")
  @ApiOperation({ summary: "Delete a provider group" })
  async remove(@Param("uid") uid: string) {
    return apiSuccess(
      await this.providerGroups.remove(uid),
      "Provider group deleted",
    );
  }
}
