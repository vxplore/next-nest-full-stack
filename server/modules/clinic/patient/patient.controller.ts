import {
  Body,
  Controller,
  Get,
  Post,
  Query,
  Req,
  ForbiddenException,
  UnauthorizedException,
  UseFilters,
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
import { OtpDeliveryService } from "../../../common/services/otp-delivery.service";
import type { ClinicRequest } from "../auth/clinic-access.guard";
import { ClinicPatientService } from "./patient.service";
import { CreatePatientDto } from "./dtos/req/create-patient.dto";
import { ListPatientsQueryDto } from "./dtos/req/list-patients-query.dto";

@ApiTags("Clinic patients")
@ApiCookieAuth("clinic_access_token")
@Controller("api/clinic/patients")
@UseFilters(ApiExceptionFilter)
export class ClinicPatientController {
  constructor(
    private readonly clinicPatientService: ClinicPatientService,
    private readonly otpDeliveryService: OtpDeliveryService,
  ) {}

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
    const permittedRoles = new Set([
      "ORG_ADMIN",
      "CENTER_MANAGER",
      "PATHOLOGIST",
      "LAB_TECHNICIAN",
      "RECEPTIONIST",
      "ACCOUNTANT",
      "STAFF",
    ]);
    if (!permittedRoles.has(request.clinicUser.role)) {
      throw new ForbiddenException("Patient creation is not permitted");
    }

    const patient = await this.clinicPatientService.createPatient(
      createPatientDto,
      request.clinicUser,
    );
    return apiSuccess(patient, "Patient created successfully");
  }

  @Get()
  @ApiOperation({ summary: "List clinic patients with filters and pagination" })
  @ApiOkResponse({ description: "Patients were retrieved." })
  async findAll(
    @Query() query: ListPatientsQueryDto,
    @Req() request: ClinicRequest,
  ) {
    if (!request.clinicUser) {
      throw new UnauthorizedException("Authentication required");
    }

    const patients = await this.clinicPatientService.findAll(
      query,
      request.clinicUser,
    );
    return apiSuccess(patients, "Patients retrieved successfully");
  }

  @Post("magic-link")
  @ApiOperation({ summary: "Send patient portal invitation link" })
  @ApiOkResponse({ description: "Invitation link sent." })
  async sendMagicLink(
    @Body()
    body: {
      patientId: string;
      channel: "sms" | "email";
      destination: string;
      expiresIn: string;
      sentTo?: string;
    },
    @Req() request: ClinicRequest,
  ) {
    if (!request.clinicUser) {
      throw new UnauthorizedException("Authentication required");
    }

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const params = new URLSearchParams({
      centerUid: request.clinicUser.centerUid,
      patientUid: body.patientId,
      destination: body.destination,
      expiresIn: body.expiresIn,
    });
    const link = `${baseUrl}/patient/login?${params.toString()}`;
    const target = body.sentTo || body.patientId;

    await this.otpDeliveryService.sendInvitationLinkFake(
      body.channel,
      target,
      link,
    );

    return apiSuccess({ sentTo: target, link }, "Invitation link sent");
  }
}
