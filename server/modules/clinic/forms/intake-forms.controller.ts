import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Req,
  UnauthorizedException,
  UseFilters,
} from "@nestjs/common";
import { ApiCookieAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { ApiExceptionFilter } from "../../../common/api-exception.filter";
import { apiSuccess } from "../../../common/helper/api-response";
import type { ClinicRequest } from "../auth/clinic-access.guard";
import { CreateSubmissionDto, IntakeFormsQueryDto } from "./dto/forms.dto";
import { FormsService } from "./forms.service";

@ApiTags("Clinic intake forms")
@ApiCookieAuth("clinic_access_token")
@Controller("api/clinic/intake-forms")
@UseFilters(ApiExceptionFilter)
export class IntakeFormsController {
  constructor(private readonly forms: FormsService) {}

  private user(request: ClinicRequest) {
    if (!request.clinicUser)
      throw new UnauthorizedException("Authentication required");
    return request.clinicUser;
  }

  @Get()
  @ApiOperation({ summary: "List patient intake submissions" })
  async list(
    @Query() query: IntakeFormsQueryDto,
    @Req() request: ClinicRequest,
  ) {
    return apiSuccess(await this.forms.intakeList(query, this.user(request)));
  }

  @Post(":formId/resend")
  async resend(@Param("formId") id: string, @Req() request: ClinicRequest) {
    return apiSuccess(await this.forms.resend(id, this.user(request)));
  }

  @Post()
  async create(
    @Body() body: CreateSubmissionDto,
    @Req() request: ClinicRequest,
  ) {
    return apiSuccess(
      await this.forms.createSubmission(body, this.user(request)),
      "Intake form sent",
    );
  }
}
