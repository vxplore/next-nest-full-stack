import { Injectable } from "@nestjs/common";
import { HttpService } from "@nestjs/axios";
import { ConfigService } from "@nestjs/config";
import { firstValueFrom } from "rxjs";

@Injectable()
export class WhatsappService {
  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {}

  async sendMessage(to: string, message: string) {
    const token = this.configService.get<string>("WHATSAPP_ACCESS_TOKEN");

    const phoneNumberId = this.configService.get<string>(
      "WHATSAPP_PHONE_NUMBER_ID",
    );

    const version = this.configService.get<string>("WHATSAPP_API_VERSION");
    const url = `https://graph.facebook.com/${version}/${phoneNumberId}/messages`;

    const response = await firstValueFrom(
      this.httpService.post(
        url,
        {
          messaging_product: "whatsapp",
          recipient_type: "individual",
          to,
          type: "text",
          text: {
            body: message,
          },
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        },
      ),
    );

    return response.data;
  }
}
