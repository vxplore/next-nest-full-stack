import { Injectable } from "@nestjs/common";
import { SuperAdminGuard } from "../pharmacy/super-admin.guard";

@Injectable()
export class OrganizationGuard extends SuperAdminGuard {}
