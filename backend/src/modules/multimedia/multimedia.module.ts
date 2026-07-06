import { Module } from '@nestjs/common';
import { MultimediaController } from './multimedia.controller';
import { MultimediaService } from './multimedia.service';
import { StorageModule } from '../../integrations/storage/storage.module';
import { CategoriesModule } from '../categories/categories.module';

@Module({
  imports: [StorageModule, CategoriesModule],
  controllers: [MultimediaController],
  providers: [MultimediaService],
})
export class MultimediaModule {}
