import { ApiProperty } from "@nestjs/swagger";
import { Status } from "../../../../../prisma/generated/prisma/enums";

export class ProgramCategoryDto {
  @ApiProperty()
  uid!: string;

  @ApiProperty()
  code!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty({ enum: Status })
  status!: Status;
}
