import { Injectable } from "@nestjs/common";
import { MailerService } from "@nestjs-modules/mailer";
import { ConfigService } from "@nestjs/config";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

@Injectable()
export class EmailService {
  constructor(
    private readonly mailerService: MailerService,
    private readonly configService: ConfigService,
  ) {}

  async sendEmail(to: string, subject: string, html: string) {
    return this.mailerService.sendMail({
      to,
      subject,
      html,
    });
  }

  async sendWelcomeEmail(to: string, name: string) {
    const safeName = escapeHtml(name);
    return this.mailerService.sendMail({
      to,
      subject: "Welcome to Lab Management",
      html: `
        <h2>Hello ${safeName},</h2>
        <p>Welcome to our Lab Management platform.</p>
        <p>Your account has been successfully created.</p>
      `,
    });
  }

  async sendProviderInvitationEmail(params: {
    to: string;
    name: string;
    acceptUrl: string;
    rejectUrl: string;
    expiresAt: Date;
    groupName?: string | null;
  }) {
    const safeName = escapeHtml(params.name);
    const safeGroup = params.groupName ? escapeHtml(params.groupName) : null;
    const safeAcceptUrl = escapeHtml(params.acceptUrl);
    const safeRejectUrl = escapeHtml(params.rejectUrl);
    const expiresLabel = params.expiresAt.toUTCString();

    return this.mailerService.sendMail({
      to: params.to,
      subject: "Provider Invitation",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: #1f2937; border: 1px solid #e5e7eb; border-radius: 8px;">
          <h2 style="margin-top: 0; color: #111827;">Hello ${safeName},</h2>
          <p style="font-size: 15px; line-height: 1.5;">
            You have been invited to join ${safeGroup ? `<strong>${safeGroup}</strong> on ` : ""}our platform as a provider.
          </p>
          <p style="font-size: 14px; color: #4b5563;">
            Please respond to this invitation using one of the options below before <strong>${escapeHtml(expiresLabel)}</strong>:
          </p>
          <div style="margin: 24px 0;">
            <a href="${safeAcceptUrl}" style="display: inline-block; padding: 12px 22px; margin-right: 12px; background-color: #16a34a; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 600;">
              Accept Invitation
            </a>
            <a href="${safeRejectUrl}" style="display: inline-block; padding: 12px 22px; background-color: #dc2626; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 600;">
              Reject Invitation
            </a>
          </div>
          <p style="font-size: 12px; color: #6b7280; margin-bottom: 0;">
            If you were not expecting this invitation, you can safely ignore this email or click Reject Invitation.
          </p>
        </div>
      `,
    });
  }
}
