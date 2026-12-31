"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var OtpDeliveryService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.OtpDeliveryService = void 0;
const common_1 = require("@nestjs/common");
let OtpDeliveryService = OtpDeliveryService_1 = class OtpDeliveryService {
    constructor() {
        this.logger = new common_1.Logger(OtpDeliveryService_1.name);
    }
    async sendEmailOtpFake(email, otp) {
        this.logger.log(`Development email OTP for ${email}: ${otp}`);
    }
    async sendSmsOtpFake(phone, otp) {
        this.logger.log(`Development SMS OTP for ${phone}: ${otp}`);
    }
};
exports.OtpDeliveryService = OtpDeliveryService;
exports.OtpDeliveryService = OtpDeliveryService = OtpDeliveryService_1 = __decorate([
    (0, common_1.Injectable)()
], OtpDeliveryService);
