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

  @Post("draft")
  @ApiOperation({ summary: "Create a clinic form draft with its content" })
  async createDraft(
    @Body()
    body: {
      title: string;
      category: CreateFormDto["category"];
      document: Record<string, unknown>;
    },
    @Req() request: ClinicRequest,
  ) {
    return apiSuccess(
      await this.forms.createDraft(
        { title: body.title, category: body.category },
        this.user(request),
        body.document as never,
      ),
      "Draft saved",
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

  @Get(":formId/versions")
  @ApiOperation({ summary: "List versions of a clinic form" })
  async versionHistory(
    @Param("formId") formId: string,
    @Req() request: ClinicRequest,
  ) {
    return apiSuccess(
      await this.forms.versionHistory(formId, this.user(request)),
    );
  }

  @Get(":formId/versions/:versionId")
  @ApiOperation({ summary: "View a saved clinic form version" })
  async versionDocument(
    @Param("formId") formId: string,
    @Param("versionId") versionId: string,
    @Req() request: ClinicRequest,
  ) {
    return apiSuccess(
      await this.forms.versionDocument(formId, versionId, this.user(request)),
    );
  }

  @Post(":formId/versions/:versionId/restore")
  @ApiOperation({ summary: "Restore a form version as a new draft" })
  async restoreVersion(
    @Param("formId") formId: string,
    @Param("versionId") versionId: string,
    @Req() request: ClinicRequest,
  ) {
    return apiSuccess(
      await this.forms.restoreVersion(formId, versionId, this.user(request)),
      "Version restored as a draft",
    );
  }

  @Delete(":formId/versions/:versionId")
  @ApiOperation({ summary: "Delete an unused clinic form version" })
  async deleteVersion(
    @Param("formId") formId: string,
    @Param("versionId") versionId: string,
    @Req() request: ClinicRequest,
  ) {
    return apiSuccess(
      await this.forms.deleteVersion(formId, versionId, this.user(request)),
      "Version deleted",
    );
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

  @Post("draft/publish")
  @ApiOperation({ summary: "Create and publish a clinic form" })
  async createAndPublish(
    @Body()
    body: {
      title: string;
      category: CreateFormDto["category"];
      document: Record<string, unknown>;
    },
    @Req() request: ClinicRequest,
  ) {
    return apiSuccess(
      await this.forms.createAndPublish(
        { title: body.title, category: body.category },
        this.user(request),
        body.document as never,
      ),
      "Form published",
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
