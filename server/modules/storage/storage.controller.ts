import {
  BadRequestException,
  Controller,
  ForbiddenException,
  Get,
  Query,
  Res,
  UseFilters,
} from "@nestjs/common";
import { ApiOperation, ApiQuery, ApiTags } from "@nestjs/swagger";
import { Response } from "express";
import { ApiExceptionFilter } from "../../common/api-exception.filter";
import { LocalStorageProvider } from "./providers/local-storage.provider";

@ApiTags("Storage")
@Controller("api/storage")
@UseFilters(ApiExceptionFilter)
export class StorageController {
  constructor(private readonly localStorageProvider: LocalStorageProvider) {}

  @Get("signed")
  @ApiOperation({
    summary: "Download a file via HMAC-signed local storage URL",
  })
  @ApiQuery({ name: "token", required: true, type: String })
  async downloadSigned(
    @Query("token") token: string | undefined,
    @Res() response: Response,
  ) {
    if (!token) {
      throw new BadRequestException("Signed token is required");
    }

    const payload = this.localStorageProvider.verifySignedToken(token);
    if (!payload || payload.action !== "get") {
      throw new ForbiddenException("Signed URL is invalid or expired");
    }

    const { stream, size } = await this.localStorageProvider.getObjectStream(
      payload.key,
    );

    if (size !== undefined) {
      response.setHeader("Content-Length", String(size));
    }
    if (payload.downloadFilename) {
      const safeName = payload.downloadFilename.replace(/["\r\n]/g, "");
      response.setHeader(
        "Content-Disposition",
        `attachment; filename="${safeName}"`,
      );
    }
    response.setHeader("X-Content-Type-Options", "nosniff");
    response.setHeader("Cache-Control", "private, no-store");

    stream.pipe(response);
  }
}
