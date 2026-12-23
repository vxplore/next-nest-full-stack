import { Injectable, Logger } from "@nestjs/common";

@Injectable()
export class OtpDeliveryService {
  private readonly logger = new Logger(OtpDeliveryService.name);

  async sendEmailOtp(email: string, otp: string): Promise<void> {
    this.logger.log(`Development email OTP for ${email}: ${otp}`);
  }

  async sendSmsOtp(phone: string, otp: string): Promise<void> {
    this.logger.log(`Development SMS OTP for ${phone}: ${otp}`);
  }
}
