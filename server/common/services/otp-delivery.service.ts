import { Injectable, Logger } from "@nestjs/common";

@Injectable()
export class OtpDeliveryService {
  private readonly logger = new Logger(OtpDeliveryService.name);

  async sendEmailOtpFake(email: string, otp: string): Promise<void> {
    this.logger.log(`Development email OTP for ${email}: ${otp}`);
  }

  async sendSmsOtpFake(phone: string, otp: string): Promise<void> {
    this.logger.log(`Development SMS OTP for ${phone}: ${otp}`);
  }
}
