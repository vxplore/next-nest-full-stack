import {
  Body,
  Controller,
  Post,
  Req,
  UnauthorizedException,
  UseFilters,
} from "@nestjs/common";
import {
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiOperation,
  ApiTags,
} from "@nestjs/swagger";
import { ApiExceptionFilter } from "../../../common/api-exception.filter";
import { apiSuccess } from "../../../common/helper/api-response";
import type { ClinicRequest } from "../auth/clinic-access.guard";
import { ClinicPatientService } from "./patient.service";
import { CreatePatientDto } from "./dtos/req/create-patient.dto";

@ApiTags("Clinic patients")
@ApiCookieAuth("clinic_access_token")
@Controller("api/clinic/patients")
@UseFilters(ApiExceptionFilter)
export class ClinicPatientController {
  constructor(private readonly clinicPatientService: ClinicPatientService) {}

  @Post()
  @ApiOperation({ summary: "Create a patient and address in the clinic" })
  @ApiCreatedResponse({ description: "Patient and address were created." })
  async createPatient(
    @Body() createPatientDto: CreatePatientDto,
    @Req() request: ClinicRequest,
  ) {
    if (!request.clinicUser) {
      throw new UnauthorizedException("Authentication required");
    }

    const patient = await this.clinicPatientService.createPatient(
      createPatientDto,
      request.clinicUser,
    );
    return apiSuccess(patient, "Patient created successfully");
  }
}
