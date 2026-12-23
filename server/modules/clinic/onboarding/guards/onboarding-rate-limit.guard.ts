import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
} from "@nestjs/common";
import { Request } from "express";

const WINDOW_MS = 15 * 60 * 1000;
const MAX_REQUESTS = 5;
const MAX_TRACKED_ADDRESSES = 5000;

@Injectable()
export class OnboardingRateLimitGuard implements CanActivate {
  // todo: Separate challenge/resend budgets and use trusted-proxy-aware shared
  // counters in multi-instance deployments.
  private readonly requests = new Map<
    string,
    { count: number; expiresAt: number }
  >();

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const now = Date.now();

    for (const [address, entry] of this.requests) {
      if (entry.expiresAt <= now) this.requests.delete(address);
    }

    const address = request.ip || "unknown";
    const entry = this.requests.get(address);
    if (entry && entry.count >= MAX_REQUESTS) {
      throw new HttpException(
        "Too many onboarding requests. Try again later.",
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    if (entry) {
      entry.count += 1;
    } else {
      if (this.requests.size >= MAX_TRACKED_ADDRESSES) {
        const oldestAddress = this.requests.keys().next().value;
        if (oldestAddress) this.requests.delete(oldestAddress);
      }
      this.requests.set(address, { count: 1, expiresAt: now + WINDOW_MS });
    }
    return true;
  }
}
