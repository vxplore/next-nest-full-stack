import { MiddlewareConsumer, Module, NestModule } from "@nestjs/common";
import { NextModule } from "./next/next.module";
import { LoggerMiddleware } from "../common/logger.middleware";
import { ConfigModule } from "@nestjs/config";
import { PrismaModule } from "./prisma/prisma.module";
import { AuthModule } from "./admin/auth/auth.module";
import { ClinicModule } from "./clinic/clinic.module";
import { AdminClinicModule } from "./admin/clinic/clinic.module";
import { PharmacyModule } from "./admin/pharmacy/pharmacy.module";
import { CentralAccountModule } from "./admin/centralAccount/centralAccount.module";
import { CenterModule } from "./admin/center/center.module";
import { OrganizationModule } from "./admin/organization/organization.module";
import { OrganizationUserModule } from "./admin/organizationUser/organizationUser.module";
import { ProgramModule } from "./admin/catalogue/program.module";
import { ProviderModule } from "./admin/provider/provider.module";
import { ProviderGroupsModule } from "./admin/provider-groups/provider-groups.module";
import { ClinicAuthModule } from "./clinic/auth/clinic-auth.module";
import { CountryDetailsModule } from "./public/countryDetails/countryDetails.module";
import { PublicProviderInvitationModule } from "./public/provider-invitation/provider-invitation.module";
import { StorageModule } from "./storage/storage.module";
import { FileUploadModule } from "./file-upload/file-upload.module";
import { MasterDataModule } from "./admin/master/master.clinic.module";
import { EmailModule } from "../common/notification/config/email/email.module";
import { WhatsappModule } from "../common/notification/config/whatsapp/whatsapp.module";
import { PatientModule } from "./patient/patient.module";
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ".env.server",
    }),
    PrismaModule,
    StorageModule,
    FileUploadModule,
    AuthModule,
    ClinicAuthModule,
    ClinicModule,
    AdminClinicModule,
    PharmacyModule,
    CentralAccountModule,
    CenterModule,
    OrganizationModule,
    OrganizationUserModule,
    ProgramModule,
    ProviderModule,
    ProviderGroupsModule,
    MasterDataModule,
    CountryDetailsModule,
    PatientModule,
    PublicProviderInvitationModule,
    NextModule,
    EmailModule,
    WhatsappModule,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(LoggerMiddleware).forRoutes("api/*");
  }
}
