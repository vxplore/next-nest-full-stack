import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import type { Request } from "express";
import * as jwt from "jsonwebtoken";

export type PatientTokenPayload = {
  patientUid: string;
  centerUid: string;
  organizationUid: string;
  centralAccountUid: string;
  type: "PATIENT";
};

export type PatientRequest = Request & {
  patient?: PatientTokenPayload;
};

export const PATIENT_COOKIE_NAME = "patient_access_token";

@Injectable()
export class PatientAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<PatientRequest>();
    const token = this.readCookie(request, PATIENT_COOKIE_NAME);
    if (!token) {
      throw new UnauthorizedException("Patient authentication required");
    }

    try {
      const secret = process.env.JWT_SECRET || "dev-patient-jwt-secret";
      const decoded = jwt.verify(token, secret) as PatientTokenPayload;
      if (decoded.type !== "PATIENT" || !decoded.patientUid) {
        throw new UnauthorizedException("Invalid patient session");
      }
      request.patient = decoded;
      return true;
    } catch {
      throw new UnauthorizedException("Invalid or expired patient session");
    }
  }

  private readCookie(request: Request, name: string): string | undefined {
    const cookies = request.cookies as Record<string, string> | undefined;
    if (cookies?.[name]) return cookies[name];

    const header = request.headers.cookie;
    if (!header) return undefined;
    for (const part of header.split(";")) {
      const [k, ...v] = part.trim().split("=");
      if (k === name) return decodeURIComponent(v.join("="));
    }
    return undefined;
  }
}
