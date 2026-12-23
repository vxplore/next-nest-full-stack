import { PartialType } from "@nestjs/swagger";
import { CreateProgramCategoryDto } from "./create-program-category.dto";

export class UpdateProgramCategoryDto extends PartialType(
  CreateProgramCategoryDto,
) {}
