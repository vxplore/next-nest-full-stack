import { Catch } from "@nestjs/common";
import { ApiExceptionFilter } from "../../../common/api-exception.filter";

@Catch()
export class PatientExceptionFilter extends ApiExceptionFilter {}
