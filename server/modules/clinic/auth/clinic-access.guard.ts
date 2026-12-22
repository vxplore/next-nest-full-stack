import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { Request } from "express";
import { ClinicAuthService } from "./clinic-auth.service";

export type ClinicRequest = Request & {
  clinicUser?: {
    uid: string;
    centralAccountUid: string;
    organizationUid: string;
    centerUid: string;
    role: string;
  };
};

const ACCESS_COOKIE = "clinic_access_token";

@Injectable()
export class ClinicAccessGuard implements CanActivate {
  constructor(private readonly authService: ClinicAuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<ClinicRequest>();
    const path = request.path.replace(/\/+$/, "") || "/";
    if (!path.startsWith("/api/clinic/") && path !== "/api/clinic") {
      return true;
    }
    if (
      path === "/api/clinic/onboarding" ||
      path.startsWith("/api/clinic/onboarding/")
    ) {
      return true;
    }

    const token = this.authService.readCookie(request, ACCESS_COOKIE);
    if (!token) throw new UnauthorizedException("Authentication required");
    const user = await this.authService.authenticateAccess(token);
    request.clinicUser = {
      uid: user.uid,
      centralAccountUid: user.centralAccountUid,
      organizationUid: user.organizationUid,
      centerUid: user.centerUid,
      role: user.role,
    };
    return true;
  }
}
