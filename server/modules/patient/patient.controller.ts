import {
  Body,
  Controller,
  Get,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UnauthorizedException,
  UseFilters,
  UseGuards,
} from "@nestjs/common";
import {
  ApiCookieAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from "@nestjs/swagger";
import type { Response } from "express";
import { apiSuccess } from "../../common/helper/api-response";
import { PatientService } from "./patient.service";
import {
  PATIENT_COOKIE_NAME,
  PatientAuthGuard,
  type PatientRequest,
} from "./guards/patient-auth.guard";
import { PatientExceptionFilter } from "./filters/patient-exception.filter";
import { SendPatientOtpDto } from "./dtos/req/send-otp.dto";
import { VerifyPatientOtpDto } from "./dtos/req/verify-otp.dto";
import { UpdatePatientDetailsDto } from "./dtos/req/update-patient-details.dto";
import {
  SaveHealthFormDraftDto,
  SubmitHealthFormDto,
} from "./dtos/req/health-form.dto";
import { SendOtpResponseDto } from "./dtos/res/otp-response.dto";
import { PatientDetailsResponseDto } from "./dtos/res/patient-details-response.dto";

@ApiTags("Patient Portal")
@Controller("api/patient")
@UseFilters(PatientExceptionFilter)
export class PatientController {
  constructor(private readonly patientService: PatientService) {}

  @Get("context")
  @ApiOperation({ summary: "Get public clinic context before patient login" })
  async getContext(
    @Query("centerUid") centerUid: string,
    @Query("patientUid") patientUid?: string,
  ) {
    const context = await this.patientService.getContext(centerUid, patientUid);
    return apiSuccess(context, "Clinic context retrieved");
  }

  @Post("auth/send-otp")
  @ApiOperation({ summary: "Send 5-digit OTP to patient email or mobile phone" })
  @ApiOkResponse({ type: SendOtpResponseDto })
  async sendOtp(@Body() dto: SendPatientOtpDto) {
    const result = await this.patientService.sendOtp(dto);
    return apiSuccess(result, "Verification code sent");
  }

  @Post("auth/verify-otp")
  @ApiOperation({ summary: "Verify 5-digit OTP and create patient session" })
  @ApiOkResponse({ type: PatientDetailsResponseDto })
  async verifyOtp(
    @Body() dto: VerifyPatientOtpDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { token, patient } = await this.patientService.verifyOtp(dto);
    res.cookie(PATIENT_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 2 * 60 * 60 * 1000,
      path: "/",
    });
    return apiSuccess(patient, "Verification successful");
  }

  @Get("details")
  @UseGuards(PatientAuthGuard)
  @ApiCookieAuth(PATIENT_COOKIE_NAME)
  @ApiOperation({ summary: "Get authenticated patient details for Confirm Details step" })
  @ApiOkResponse({ type: PatientDetailsResponseDto })
  async getDetails(@Req() req: PatientRequest) {
    if (!req.patient) {
      throw new UnauthorizedException("Patient authentication required");
    }
    const details = await this.patientService.getDetails(
      req.patient.patientUid,
      req.patient.centerUid,
    );
    return apiSuccess(details, "Patient details retrieved");
  }

  @Patch("details")
  @UseGuards(PatientAuthGuard)
  @ApiCookieAuth(PATIENT_COOKIE_NAME)
  @ApiOperation({ summary: "Update patient details in Confirm Details step" })
  @ApiOkResponse({ type: PatientDetailsResponseDto })
  async updateDetails(
    @Req() req: PatientRequest,
    @Body() dto: UpdatePatientDetailsDto,
  ) {
    if (!req.patient) {
      throw new UnauthorizedException("Patient authentication required");
    }
    const updated = await this.patientService.updateDetails(
      req.patient.patientUid,
      req.patient.centerUid,
      dto,
    );
    return apiSuccess(updated, "Patient details saved");
  }

  @Get("health-form")
  @UseGuards(PatientAuthGuard)
  @ApiCookieAuth(PATIENT_COOKIE_NAME)
  @ApiOperation({
    summary: "Fetch assigned health form and any saved draft answers",
  })
  async getHealthForm(@Req() req: PatientRequest) {
    if (!req.patient) {
      throw new UnauthorizedException("Patient authentication required");
    }
    const form = await this.patientService.getHealthForm(
      req.patient.patientUid,
      req.patient.centerUid,
    );
    return apiSuccess(form, "Health form retrieved");
  }

  @Patch("health-form/draft")
  @UseGuards(PatientAuthGuard)
  @ApiCookieAuth(PATIENT_COOKIE_NAME)
  @ApiOperation({ summary: "Save health form answers as draft" })
  async saveHealthFormDraft(
    @Req() req: PatientRequest,
    @Body() dto: SaveHealthFormDraftDto,
  ) {
    if (!req.patient) {
      throw new UnauthorizedException("Patient authentication required");
    }
    const saved = await this.patientService.saveHealthFormDraft(
      req.patient.patientUid,
      req.patient.centerUid,
      dto,
    );
    return apiSuccess(saved, "Draft saved");
  }

  @Post("health-form/submit")
  @UseGuards(PatientAuthGuard)
  @ApiCookieAuth(PATIENT_COOKIE_NAME)
  @ApiOperation({ summary: "Submit completed health form for provider review" })
  async submitHealthForm(
    @Req() req: PatientRequest,
    @Body() dto: SubmitHealthFormDto,
  ) {
    if (!req.patient) {
      throw new UnauthorizedException("Patient authentication required");
    }
    const submitted = await this.patientService.submitHealthForm(
      req.patient.patientUid,
      req.patient.centerUid,
      dto,
    );
    return apiSuccess(submitted, "Health form submitted");
  }
}
