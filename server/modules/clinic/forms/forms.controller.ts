import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  Req,
  UnauthorizedException,
  UseFilters,
} from "@nestjs/common";
import { ApiCookieAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { ApiExceptionFilter } from "../../../common/api-exception.filter";
import { apiSuccess } from "../../../common/helper/api-response";
import type { ClinicRequest } from "../auth/clinic-access.guard";
import { CreateFormDto, ListFormsQueryDto } from "./dto/forms.dto";
import { FormsService } from "./forms.service";

@ApiTags("Clinic forms")
@ApiCookieAuth("clinic_access_token")
@Controller("api/clinic/forms")
@UseFilters(ApiExceptionFilter)
export class FormsController {
  constructor(private readonly forms: FormsService) {}

  private user(request: ClinicRequest) {
    if (!request.clinicUser)
      throw new UnauthorizedException("Authentication required");
    return request.clinicUser;
  }

  @Get()
  @ApiOperation({ summary: "List clinic form templates" })
  async list(@Query() query: ListFormsQueryDto, @Req() request: ClinicRequest) {
    return apiSuccess(await this.forms.list(query, this.user(request)));
  }

  @Post()
  @ApiOperation({ summary: "Create a clinic form draft" })
  async create(@Body() body: CreateFormDto, @Req() request: ClinicRequest) {
    return apiSuccess(
      await this.forms.create(body, this.user(request)),
      "Form created",
    );
  }

  @Delete(":formId")
  @ApiOperation({ summary: "Delete a clinic-owned form" })
  async delete(@Param("formId") formId: string, @Req() request: ClinicRequest) {
    return apiSuccess(
      await this.forms.delete(formId, this.user(request)),
      "Form deleted",
    );
  }

  @Get(":formId/builder")
  async builder(
    @Param("formId") formId: string,
    @Req() request: ClinicRequest,
  ) {
    return apiSuccess(await this.forms.builder(formId, this.user(request)));
  }

  @Put(":formId/draft")
  async saveDraft(
    @Param("formId") formId: string,
    @Body() document: Record<string, unknown>,
    @Req() request: ClinicRequest,
  ) {
    return apiSuccess(
      await this.forms.saveDraft(formId, document as never, this.user(request)),
      "Draft saved",
    );
  }

  @Post(":formId/publish")
  async publish(
    @Param("formId") formId: string,
    @Req() request: ClinicRequest,
  ) {
    return apiSuccess(
      await this.forms.publish(formId, this.user(request)),
      "Form published",
    );
  }
}
