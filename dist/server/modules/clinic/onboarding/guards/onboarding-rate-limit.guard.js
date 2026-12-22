"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.OnboardingRateLimitGuard = void 0;
const common_1 = require("@nestjs/common");
const WINDOW_MS = 15 * 60 * 1000;
const MAX_REQUESTS = 5;
const MAX_TRACKED_ADDRESSES = 5000;
let OnboardingRateLimitGuard = class OnboardingRateLimitGuard {
    constructor() {
        this.requests = new Map();
    }
    canActivate(context) {
        const request = context.switchToHttp().getRequest();
        const now = Date.now();
        for (const [address, entry] of this.requests) {
            if (entry.expiresAt <= now)
                this.requests.delete(address);
        }
        const address = request.ip || "unknown";
        const entry = this.requests.get(address);
        if (entry && entry.count >= MAX_REQUESTS) {
            throw new common_1.HttpException("Too many onboarding requests. Try again later.", common_1.HttpStatus.TOO_MANY_REQUESTS);
        }
        if (entry) {
            entry.count += 1;
        }
        else {
            if (this.requests.size >= MAX_TRACKED_ADDRESSES) {
                const oldestAddress = this.requests.keys().next().value;
                if (oldestAddress)
                    this.requests.delete(oldestAddress);
            }
            this.requests.set(address, { count: 1, expiresAt: now + WINDOW_MS });
        }
        return true;
    }
};
exports.OnboardingRateLimitGuard = OnboardingRateLimitGuard;
exports.OnboardingRateLimitGuard = OnboardingRateLimitGuard = __decorate([
    (0, common_1.Injectable)()
], OnboardingRateLimitGuard);
