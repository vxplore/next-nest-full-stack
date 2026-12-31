import {
  BadRequestException,
  Controller,
  Get,
  HttpException,
  Query,
  Req,
  Res,
} from "@nestjs/common";
import { ApiOperation, ApiQuery, ApiTags } from "@nestjs/swagger";
import type { Request, Response } from "express";
import { apiSuccess } from "../../../common/helper/api-response";
import { ProviderService } from "../../admin/provider/provider.service";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderStatusHtml(params: {
  title: string;
  badgeText: string;
  accentColor: string;
  message: string;
  buttonText?: string;
  buttonUrl?: string;
}): string {
  const button =
    params.buttonText && params.buttonUrl
      ? `<a class="button" href="${escapeHtml(params.buttonUrl)}">${escapeHtml(params.buttonText)}</a>`
      : "";

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(params.title)}</title>
    <style>
      body { font-family: Arial, sans-serif; background: #f8fafc; color: #0f172a; margin: 0; padding: 40px 16px; }
      .card { max-width: 480px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 32px; box-shadow: 0 4px 12px rgba(15, 23, 42, 0.06); }
      .badge { display: inline-block; padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: 600; color: #ffffff; background: ${params.accentColor}; margin-bottom: 12px; }
      h1 { font-size: 22px; margin: 0 0 12px; }
      p { font-size: 15px; line-height: 1.5; color: #475569; margin: 0; }
      .button { display: inline-block; margin-top: 24px; padding: 10px 16px; border-radius: 6px; background: #16a34a; color: #ffffff; font-size: 14px; font-weight: 600; text-decoration: none; }
    </style>
  </head>
  <body>
    <div class="card">
      <span class="badge">${escapeHtml(params.badgeText)}</span>
      <h1>${escapeHtml(params.title)}</h1>
      <p>${escapeHtml(params.message)}</p>
      ${button}
    </div>
  </body>
</html>`;
}

@ApiTags("Public provider invitations")
@Controller("provider-invitations")
export class PublicProviderInvitationController {
  constructor(private readonly providerService: ProviderService) {}

  @Get("respond")
  @ApiOperation({
    summary: "Accept or reject a provider invitation via email link",
  })
  @ApiQuery({ name: "token", required: true, type: String })
  @ApiQuery({ name: "accept", required: true, enum: ["true", "false"] })
  async respond(
    @Query("token") token: string | undefined,
    @Query("accept") acceptParam: string | undefined,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const wantsJson = Boolean(
      req.headers.accept && req.headers.accept.includes("application/json"),
    );

    try {
      if (!token || !token.trim()) {
        throw new BadRequestException("Invitation token is required");
      }
      if (acceptParam !== "true" && acceptParam !== "false") {
        throw new BadRequestException("accept must be true or false");
      }

      const accept = acceptParam === "true";
      const updated = await this.providerService.respondToInvitation(
        token,
        accept,
      );

      if (wantsJson) {
        return res.json(
          apiSuccess(
            updated,
            accept
              ? "Provider invitation accepted"
              : "Provider invitation rejected",
          ),
        );
      }

      const data =
        updated.data && typeof updated.data === "object"
          ? (updated.data as Record<string, unknown>)
          : {};
      const providerName =
        typeof data.name === "string" && data.name.trim()
          ? data.name.trim()
          : "Provider";

      return res
        .status(200)
        .type("html")
        .send(
          renderStatusHtml({
            title: accept ? "Invitation Accepted" : "Invitation Rejected",
            badgeText: updated.status,
            accentColor: accept ? "#16a34a" : "#dc2626",
            message: accept
              ? `Thank you, ${providerName}. Your provider invitation has been accepted. Please log in to your provider account using the button below.`
              : `${providerName}, you have declined the provider invitation.`,
            buttonText: accept ? "Login to Provider Portal" : undefined,
            buttonUrl: accept
              ? `${(
                  process.env.APP_URL ||
                  process.env.NEXT_PUBLIC_APP_URL ||
                  "http://localhost:3000"
                ).replace(/\/+$/, "")}/provider/login`
              : undefined,
          }),
        );
    } catch (error) {
      const status = error instanceof HttpException ? error.getStatus() : 500;
      const message =
        error instanceof HttpException
          ? error.message
          : "Unable to process invitation response";

      if (wantsJson) {
        return res.status(status).json({
          success: false,
          statusCode: status,
          message,
        });
      }

      return res
        .status(status)
        .type("html")
        .send(
          renderStatusHtml({
            title: "Invitation Error",
            badgeText: "ERROR",
            accentColor: "#64748b",
            message,
          }),
        );
    }
  }
}
