import { Injectable } from "@nestjs/common";
import { MailerService } from "@nestjs-modules/mailer";
import { ConfigService } from "@nestjs/config";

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
    return this.mailerService.sendMail({
      to,
      subject: "Welcome to Lab Management",
      html: `
        <h2>Hello ${name},</h2>
        <p>Welcome to our Lab Management platform.</p>
        <p>Your account has been successfully created.</p>
      `,
    });
  }
}
