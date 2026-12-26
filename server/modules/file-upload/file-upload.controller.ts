import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  Post,
  Req,
  UnauthorizedException,
  UploadedFile,
  UseFilters,
  UseGuards,
  UseInterceptors,
  ValidationPipe,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import {
  ApiBody,
  ApiConsumes,
  ApiCookieAuth,
  ApiHeader,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from "@nestjs/swagger";
import { Request } from "express";
import { ApiExceptionFilter } from "../../common/api-exception.filter";
import { apiSuccess } from "../../common/helper/api-response";
import { AuthService } from "../admin/auth/auth.service";
import { AdminAuthGuard } from "../admin/auth/auth.guard";
import { SameOriginGuard } from "../admin/auth/same-origin.guard";
import { ClinicAuthService } from "../clinic/auth/clinic-auth.service";
import {
  FileUidParamDto,
  GlobalUploadResponseDto,
  OrganizationUidParamDto,
  TempUploadResponseDto,
  UploadTempFileBodyDto,
} from "./dto/file-upload.dto";
import { FileOutboxService } from "./file-outbox.service";
import {
  FileActorContext,
  FileUploadService,
  UploadedFileInput,
} from "./file-upload.service";

@ApiTags("File uploads")
@Controller("api/files")
@UseFilters(ApiExceptionFilter)
export class FileUploadController {
  constructor(
    private readonly fileUploadService: FileUploadService,
    private readonly fileOutboxService: FileOutboxService,
    private readonly adminAuthService: AuthService,
    private readonly clinicAuthService: ClinicAuthService,
  ) {}

  private async resolveOptionalActor(
    request: Request,
    ownershipToken?: string,
  ): Promise<FileActorContext> {
    const adminToken = this.adminAuthService.readCookie(
      request,
      "platform_admin_access",
    );
    if (adminToken) {
      try {
        const admin = await this.adminAuthService.authenticate(adminToken);
        return {
          actorUid: admin.uid,
          actorType: "PLATFORM_ADMIN",
          ownershipToken,
        };
      } catch {
        // Fall through to clinic or anonymous token context
      }
    }

    const clinicToken = this.clinicAuthService.readCookie(
      request,
      "clinic_access_token",
    );
    if (clinicToken) {
      try {
        const clinicUser =
          await this.clinicAuthService.authenticateAccess(clinicToken);
        return {
          actorUid: clinicUser.uid,
          actorType: "ORGANIZATION_USER",
          organizationUid: clinicUser.organizationUid,
          ownershipToken,
        };
      } catch {
        // Fall through
      }
    }

    return {
      actorType: "CUSTOMER",
      ownershipToken,
    };
  }

  private async requireAuthenticatedActor(
    request: Request,
    ownershipToken?: string,
  ): Promise<FileActorContext> {
    const actor = await this.resolveOptionalActor(request, ownershipToken);
    if (!actor.actorUid && !actor.ownershipToken) {
      throw new UnauthorizedException("Authentication required.");
    }
    return actor;
  }

  // global file upload (stores PDFs in pdf/ and images in images/)
  @Post("upload")
  @UseInterceptors(FileInterceptor("file"))
  @ApiConsumes("multipart/form-data")
  @ApiOperation({
    summary:
      "Global file upload (stores PDFs in pdf/ folder and images in images/ folder)",
  })
  @ApiBody({
    schema: {
      type: "object",
      required: ["file"],
      properties: {
        file: { type: "string", format: "binary" },
        idempotencyKey: { type: "string" },
      },
    },
  })
  @ApiOkResponse({ type: GlobalUploadResponseDto })
  async uploadGlobal(
    @UploadedFile() file: UploadedFileInput | undefined,
    @Body(new ValidationPipe({ transform: true, whitelist: true }))
    body: UploadTempFileBodyDto,
    @Req() request: Request,
  ) {
    const actor = await this.resolveOptionalActor(request);
    const result = await this.fileUploadService.uploadGlobal(
      file,
      actor,
      body.idempotencyKey,
    );
    return apiSuccess(result, "File uploaded successfully.");
  }

  // upload temporary files
  @Post("temp")
  @UseInterceptors(FileInterceptor("file"))
  @ApiConsumes("multipart/form-data")
  @ApiOperation({ summary: "Upload a file to temporary storage" })
  @ApiBody({
    schema: {
      type: "object",
      required: ["file"],
      properties: {
        file: { type: "string", format: "binary" },
        idempotencyKey: { type: "string" },
      },
    },
  })
  @ApiOkResponse({ type: TempUploadResponseDto })
  async uploadTemp(
    @UploadedFile() file: UploadedFileInput | undefined,
    @Body(new ValidationPipe({ transform: true, whitelist: true }))
    body: UploadTempFileBodyDto,
    @Req() request: Request,
  ) {
    const actor = await this.resolveOptionalActor(request);
    const result = await this.fileUploadService.uploadTemporary(
      file,
      actor,
      body.idempotencyKey,
    );
    return apiSuccess(result, "Temporary file uploaded.");
  }

  // Delete temporary uploaded file
  @Delete("temp/:uid")
  @ApiOperation({ summary: "Delete a temporary uploaded file" })
  @ApiHeader({
    name: "x-upload-token",
    required: false,
    description: "Ownership token returned by temporary upload",
  })
  async deleteTemp(
    @Param(new ValidationPipe({ transform: true, whitelist: true }))
    params: FileUidParamDto,
    @Headers("x-upload-token") ownershipToken: string | undefined,
    @Req() request: Request,
  ) {
    const actor = await this.requireAuthenticatedActor(request, ownershipToken);
    const result = await this.fileUploadService.deleteTemporary(
      params.uid,
      actor,
    );
    return apiSuccess(result, "Temporary file deleted.");
  }

  // get single download file
  @Get(":uid/download-url")
  @ApiOperation({ summary: "Get a signed download URL for a file" })
  @ApiHeader({ name: "x-upload-token", required: false })
  async getDownloadUrl(
    @Param(new ValidationPipe({ transform: true, whitelist: true }))
    params: FileUidParamDto,
    @Headers("x-upload-token") ownershipToken: string | undefined,
    @Req() request: Request,
  ) {
    const actor = await this.requireAuthenticatedActor(request, ownershipToken);
    const result = await this.fileUploadService.getSignedDownloadUrl(
      params.uid,
      actor,
    );
    return apiSuccess(result);
  }

  // oganization belongs files
  @Get("organization/:organizationUid")
  @ApiOperation({ summary: "List files belonging to an organization" })
  async listOrganizationFiles(
    @Param(new ValidationPipe({ transform: true, whitelist: true }))
    params: OrganizationUidParamDto,
    @Req() request: Request,
  ) {
    const actor = await this.requireAuthenticatedActor(request);
    if (!actor.actorUid) {
      throw new UnauthorizedException("Authentication required.");
    }
    const result = await this.fileUploadService.listOrganizationFiles(
      params.organizationUid,
      actor,
    );
    return apiSuccess(result);
  }

  // failed storage outbox jobs
  @Post("admin/outbox/retry")
  @UseGuards(SameOriginGuard, AdminAuthGuard)
  @ApiCookieAuth("platform_admin_access")
  @ApiOperation({ summary: "Retry failed storage outbox jobs" })
  async retryOutbox() {
    const result = await this.fileOutboxService.retryFailedJobs();
    return apiSuccess(result, "Outbox retry completed.");
  }

  // clear expired temporary uploads
  @Post("admin/cleanup-expired")
  @UseGuards(SameOriginGuard, AdminAuthGuard)
  @ApiCookieAuth("platform_admin_access")
  @ApiOperation({ summary: "Clean up expired temporary uploads" })
  async cleanupExpired() {
    const result = await this.fileUploadService.cleanupExpiredUploads();
    return apiSuccess(result, "Expired temporary uploads cleaned up.");
  }
}

//
