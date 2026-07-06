import { Module } from '@nestjs/common';
import { DictionaryController } from './dictionary.controller';
import { DictionaryService } from './dictionary.service';
import { StorageModule } from '../../integrations/storage/storage.module';
import { CategoriesModule } from '../categories/categories.module';

@Module({
  imports: [StorageModule, CategoriesModule],
  controllers: [DictionaryController],
  providers: [DictionaryService],
})
export class DictionaryModule {}
