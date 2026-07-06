import { Module } from '@nestjs/common';
import { GuidesController } from './guides.controller';
import { GuidesService } from './guides.service';
import { DriveModule } from '../../integrations/google-drive/drive.module';
import { ClassesModule } from '../classes/classes.module';

@Module({
  imports: [DriveModule, ClassesModule],
  controllers: [GuidesController],
  providers: [GuidesService],
  exports: [GuidesService],
})
export class GuidesModule {}
