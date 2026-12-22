import {
  Body,
  Controller,
  Get,
  Post,
  Query,
  UseFilters,
  UseGuards,
} from "@nestjs/common";
import {
  ApiCreatedResponse,
  ApiExtraModels,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  getSchemaPath,
} from "@nestjs/swagger";
import { ApiExceptionFilter } from "../../../../common/api-exception.filter";
import { apiSuccess } from "../../../../common/helper/api-response";
import {
  CheckOnboardingOwnerQueryDto,
  CheckOnboardingOwnerResponseDto,
  SendOnboardingOtpDto,
  SendOnboardingOtpResponseDto,
  SubmitClinicOnboardingDto,
  VerifyOnboardingOtpDto,
  VerifyOnboardingOtpResponseDto,
} from "../dto/req/onboarding.dto";
import { OnboardingRateLimitGuard } from "../guards/onboarding-rate-limit.guard";
import { OnboardingService } from "../onboarding.service";

// eslint-disable-next-line @typescript-eslint/no-unsafe-function-type
function successResponse(model: Function, description: string) {
  return ApiOkResponse({
    description,
    schema: {
      type: "object",
      required: ["success", "data"],
      properties: {
        success: { type: "boolean", example: true },
        data: { $ref: getSchemaPath(model) },
      },
    },
  });
}

@ApiTags("Clinic onboarding")
@ApiExtraModels(
  CheckOnboardingOwnerResponseDto,
  SendOnboardingOtpResponseDto,
  VerifyOnboardingOtpResponseDto,
)
@Controller("api/clinic/onboarding")
@UseFilters(ApiExceptionFilter)
@UseGuards(OnboardingRateLimitGuard)
export class ClinicOnboardingController {
  constructor(private readonly onboardingService: OnboardingService) {}

  @Get("owner/check")
  @ApiOperation({
    summary: "Check whether clinic owner contact details are registered",
  })
  @successResponse(
    CheckOnboardingOwnerResponseDto,
    "Whether the email or phone is already registered.",
  )
  async checkOwnerExists(@Query() query: CheckOnboardingOwnerQueryDto) {
    const exists = await this.onboardingService.checkOwnerExists(
      query.email,
      query.phone,
    );
    return apiSuccess({ exists });
  }

  @Post("otp/send")
  @ApiOperation({
    summary: "Generate onboarding email and phone OTPs",
    description:
      "For local development, generated OTPs are printed to the server terminal.",
  })
  @successResponse(
    SendOnboardingOtpResponseDto,
    "Onboarding OTPs were generated.",
  )
  async sendOtps(@Body() dto: SendOnboardingOtpDto) {
    return apiSuccess(
      await this.onboardingService.sendOnboardingOtps(dto.email, dto.phone),
    );
  }

  @Post("otp/verify")
  @ApiOperation({
    summary: "Verify onboarding email and phone OTPs",
  })
  @successResponse(
    VerifyOnboardingOtpResponseDto,
    "Both onboarding OTPs were verified.",
  )
  async verifyOtps(@Body() dto: VerifyOnboardingOtpDto) {
    return apiSuccess(await this.onboardingService.verifyOnboardingOtps(dto));
  }

  @Post()
  @ApiOperation({
    summary: "Submit a clinic onboarding application",
    description:
      "Creates pending tenant entities and an owner account for platform review. Login remains disabled until approval.",
  })
  @ApiCreatedResponse({
    description: "Pending tenant entities were created for review.",
  })
  submit(@Body() dto: SubmitClinicOnboardingDto) {
    return this.onboardingService.submitOnboardingApplication(dto);
  }
}
