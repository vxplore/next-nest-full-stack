import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreatePatientDto } from "./dtos/req/create-patient.dto";
import type { ClinicRequest } from "../auth/clinic-access.guard";

@Injectable()
export class ClinicPatientService {
  constructor(private readonly prisma: PrismaService) {}

  async createPatient(
    createPatientDto: CreatePatientDto,
    clinicUser: NonNullable<ClinicRequest["clinicUser"]>,
  ) {
    const patient = await this.prisma.patient.create({
      data: {
        central_account_uid: clinicUser.centralAccountUid,
        organization_uid: clinicUser.organizationUid,
        center_uid: clinicUser.centerUid,
        first_name: createPatientDto.firstName.trim(),
        last_name: createPatientDto.lastName.trim(),
        email: createPatientDto.email?.trim().toLowerCase() || null,
        phone: createPatientDto.mobile.trim(),
        dob: new Date(createPatientDto.dob),
        addresses: {
          create: {
            central_account_uid: clinicUser.centralAccountUid,
            organization_uid: clinicUser.organizationUid,
            address_type: createPatientDto.address.addressType,
            address_line_1: createPatientDto.address.addressLine1.trim(),
            address_line_2:
              createPatientDto.address.addressLine2?.trim() || null,
            city: createPatientDto.address.city.trim(),
            state: createPatientDto.address.state?.trim() || null,
            postal_code: createPatientDto.address.postalCode?.trim() || null,
            country_code: createPatientDto.address.countryCode,
            is_default: createPatientDto.address.isDefault,
          },
        },
      },
      select: {
        uid: true,
        first_name: true,
        last_name: true,
      },
    });

    return {
      id: patient.uid,
      name: `${patient.first_name} ${patient.last_name}`,
    };
  }
}
