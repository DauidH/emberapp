import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD, APP_FILTER } from '@nestjs/core';
import { envValidationSchema } from './config/env.validation';
import { PrismaModule } from './database/prisma.module';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { HealthModule } from './modules/health/health.module';
import { CategoriesModule } from './modules/categories/categories.module';
import { DictionaryModule } from './modules/dictionary/dictionary.module';
import { StorageModule } from './integrations/storage/storage.module';
import { DriveModule } from './integrations/google-drive/drive.module';
import { ClassesModule } from './modules/classes/classes.module';
import { GuidesModule } from './modules/guides/guides.module';
import { SubmissionsModule } from './modules/submissions/submissions.module';
import { MultimediaModule } from './modules/multimedia/multimedia.module';
import { GamesModule } from './modules/games/games.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env'],
      validationSchema: envValidationSchema,
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 60_000,
        limit: 100,
      },
    ]),
    PrismaModule,
    AuthModule,
    UsersModule,
    HealthModule,
    StorageModule,
    DriveModule,
    CategoriesModule,
    DictionaryModule,
    ClassesModule,
    GuidesModule,
    SubmissionsModule,
    MultimediaModule,
    GamesModule,
  ],
  providers: [
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
