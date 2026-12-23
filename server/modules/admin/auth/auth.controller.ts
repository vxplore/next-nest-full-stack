import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Req,
  Res,
  UseFilters,
  UseGuards,
} from "@nestjs/common";
import {
  ApiCookieAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { Request, Response } from "express";
import { AdminAuthGuard, AdminRequest } from "./auth.guard";
import { AuthService } from "./auth.service";
import { LoginDto } from "./dto/login.dto";
import { SignupDto } from "./dto/signup.dto";
import { ApiExceptionFilter } from "../../../common/api-exception.filter";
import { apiSuccess } from "../../../common/helper/api-response";
import { SameOriginGuard } from "./same-origin.guard";
import {
  AdminsResponseDto,
  AuthResponseDto,
  ErrorResponseDto,
  LoginAttemptsResponseDto,
} from "./dto/auth-response.dto";
import { AdminUidParamDto, UpdateAdminDto } from "./dto/admin-management.dto";

@ApiTags("Platform admin authentication")
@Controller("api/admin/auth")
@UseGuards(SameOriginGuard)
@UseFilters(ApiExceptionFilter)
@ApiResponse({
  status: 401,
  description: "Authentication required or session invalid",
  type: ErrorResponseDto,
})
@ApiResponse({
  status: 403,
  description: "Operation not permitted",
  type: ErrorResponseDto,
})
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post("login")
  @HttpCode(200)
  @ApiOperation({ summary: "Sign in and set session cookies" })
  @ApiResponse({
    status: 200,
    description: "Authenticated",
    type: AuthResponseDto,
  })
  @ApiResponse({ status: 401, description: "Invalid credentials" })
  login(
    @Body() data: LoginDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    return this.authService.login(data, request, response);
  }

  @Post("signup")
  @UseGuards(AdminAuthGuard)
  @ApiCookieAuth("platform_admin_access")
  @ApiOperation({ summary: "Create a platform admin (super admin only)" })
  @ApiResponse({
    status: 201,
    description: "Admin created",
    type: AuthResponseDto,
  })
  @ApiResponse({ status: 403, description: "Super admin required" })
  signup(@Body() data: SignupDto, @Req() request: AdminRequest) {
    return this.authService.signup(data, request.admin);
  }

  @Post("refresh")
  @HttpCode(200)
  @ApiOperation({ summary: "Rotate the refresh session cookie" })
  @ApiResponse({
    status: 200,
    description: "Session refreshed",
    type: AuthResponseDto,
  })
  @ApiResponse({ status: 401, description: "Invalid or expired session" })
  refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    return this.authService.refresh(request, response);
  }

  @Post("logout")
  @HttpCode(200)
  @ApiOperation({
    summary: "Revoke the current refresh session and clear cookies",
  })
  @ApiResponse({
    status: 200,
    description: "Logged out",
    type: AuthResponseDto,
  })
  logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    return this.authService.logout(request, response);
  }

  @Get("login-attempts")
  @UseGuards(AdminAuthGuard)
  @ApiCookieAuth("platform_admin_access")
  @ApiOperation({
    summary: "List the latest login attempts (super admin only)",
  })
  @ApiResponse({
    status: 200,
    description: "Latest 50 login attempts",
    type: LoginAttemptsResponseDto,
  })
  @ApiResponse({ status: 403, description: "Super admin required" })
  loginAttempts(@Req() request: AdminRequest) {
    return this.authService.loginAttempts(request.admin);
  }

  @Get("me")
  @UseGuards(AdminAuthGuard)
  @ApiCookieAuth("platform_admin_access")
  @ApiOperation({ summary: "Get the authenticated admin identity" })
  @ApiResponse({
    status: 200,
    description: "Authenticated admin",
    type: AuthResponseDto,
  })
  me(@Req() request: AdminRequest) {
    return apiSuccess(request.admin);
  }
  @Get("list-admin")
  @UseGuards(AdminAuthGuard)
  @ApiCookieAuth("platform_admin_access")
  @ApiOperation({ summary: "List all platform admins (super admin only)" })
  @ApiResponse({
    status: 200,
    description: "All platform admins",
    type: AdminsResponseDto,
  })
  @ApiResponse({ status: 403, description: "Super admin required" })
  listAdmin(@Req() request: AdminRequest) {
    return this.authService.listAdmins(request.admin);
  }
  
  @Patch("admin/:uid")
  @UseGuards(AdminAuthGuard)
  @ApiCookieAuth("platform_admin_access")
  @ApiOperation({
    summary: "Update a normal platform admin (super admin only)",
  })
  @ApiResponse({
    status: 200,
    description: "Admin updated",
    type: AuthResponseDto,
  })
  updateAdmin(
    @Param() params: AdminUidParamDto,
    @Body() data: UpdateAdminDto,
    @Req() request: AdminRequest,
  ) {
    return this.authService.updateAdmin(params.uid, data, request.admin);
  }

  @Delete("admin/:uid")
  @UseGuards(AdminAuthGuard)
  @ApiCookieAuth("platform_admin_access")
  @ApiOperation({
    summary: "Delete a normal platform admin (super admin only)",
  })
  @ApiResponse({
    status: 200,
    description: "Admin deleted",
    type: AuthResponseDto,
  })
  deleteAdmin(@Param() params: AdminUidParamDto, @Req() request: AdminRequest) {
    return this.authService.deleteAdmin(params.uid, request.admin);
  }

}

