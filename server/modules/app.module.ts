import { MiddlewareConsumer, Module, NestModule } from "@nestjs/common";
// import { TasksModule } from "./tasks/tasks.module";
import { NextModule } from "./next/next.module";
import { LoggerMiddleware } from "../common/logger.middleware";
import { ConfigModule } from "@nestjs/config";
import { PrismaModule } from "./prisma/prisma.module";
import { AuthModule } from "./admin/auth/auth.module";
import { ClinicModule } from "./clinic/clinic.module";
import { PharmacyModule } from "./admin/pharmacy/pharmacy.module";
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ".env.server",
    }),
    PrismaModule,
    // TasksModule,
    AuthModule,
    ClinicModule,
    PharmacyModule,
    NextModule,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(LoggerMiddleware).forRoutes("api/*");
  }
}
