import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UnauthorizedException,
  UseFilters,
} from "@nestjs/common";
import {
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from "@nestjs/swagger";
import { ApiExceptionFilter } from "../../../common/api-exception.filter";
import { apiSuccess } from "../../../common/helper/api-response";
import type { ClinicRequest } from "../auth/clinic-access.guard";
import {
  CreateProductDto,
  ListProductsQueryDto,
  UpdateProductDto,
} from "./dtos/request/create-product.dto";
import {
  ProductCategoryDto,
  ProductDetailsDto,
  ProductEditorDetailsDto,
  ProductFormOptionDto,
  ProductListResponseDto,
  ProductTabCountsDto,
} from "./dtos/response/product-details.dto";
import { ProductsService } from "./products.service";

@ApiTags("Clinic products")
@ApiCookieAuth("clinic_access_token")
@Controller("api/clinic/products")
@UseFilters(ApiExceptionFilter)
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  private user(request: ClinicRequest) {
    if (!request.clinicUser) {
      throw new UnauthorizedException("Authentication required");
    }
    return request.clinicUser;
  }

  @Get("counts")
  @ApiOperation({ summary: "Get clinic product tab counts" })
  @ApiOkResponse({ type: ProductTabCountsDto })
  async counts(@Req() request: ClinicRequest) {
    return apiSuccess(await this.products.counts(this.user(request)));
  }

  @Get("categories")
  @ApiOperation({
    summary: "List active program categories for clinic products",
  })
  @ApiOkResponse({
    type: ProductCategoryDto,
    isArray: true,
    description: "Active program categories retrieved.",
  })
  async categories(@Req() request: ClinicRequest) {
    this.user(request);
    return apiSuccess(await this.products.categories());
  }

  @Get("forms")
  @ApiOperation({
    summary: "List active forms available to bind to clinic products",
  })
  @ApiOkResponse({
    type: ProductFormOptionDto,
    isArray: true,
    description: "Active forms retrieved.",
  })
  async forms(@Req() request: ClinicRequest) {
    return apiSuccess(await this.products.availableForms(this.user(request)));
  }

  @Get()
  @ApiOperation({ summary: "List products for the current clinic" })
  @ApiOkResponse({ type: ProductListResponseDto })
  async list(
    @Query() query: ListProductsQueryDto,
    @Req() request: ClinicRequest,
  ) {
    return apiSuccess(await this.products.list(query, this.user(request)));
  }

  @Get(":id")
  @ApiOperation({ summary: "Get a clinic product for editing" })
  @ApiOkResponse({ type: ProductEditorDetailsDto })
  async get(@Param("id") id: string, @Req() request: ClinicRequest) {
    return apiSuccess(await this.products.get(id, this.user(request)));
  }

  @Post()
  @ApiOperation({ summary: "Create a product for the current clinic" })
  @ApiCreatedResponse({ type: ProductDetailsDto })
  async create(@Body() body: CreateProductDto, @Req() request: ClinicRequest) {
    return apiSuccess(
      await this.products.create(body, this.user(request)),
      "Product created",
    );
  }

  @Patch(":id")
  @ApiOperation({ summary: "Update a clinic product and its plans" })
  @ApiOkResponse({ type: ProductEditorDetailsDto })
  async update(
    @Param("id") id: string,
    @Body() body: UpdateProductDto,
    @Req() request: ClinicRequest,
  ) {
    return apiSuccess(
      await this.products.update(id, body, this.user(request)),
      "Product updated",
    );
  }
}
