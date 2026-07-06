import { Module } from '@nestjs/common';
import { SubmissionsController } from './submissions.controller';
import { SubmissionsService } from './submissions.service';
import { DriveModule } from '../../integrations/google-drive/drive.module';
import { ClassesModule } from '../classes/classes.module';

@Module({
  imports: [DriveModule, ClassesModule],
  controllers: [SubmissionsController],
  providers: [SubmissionsService],
})
export class SubmissionsModule {}
