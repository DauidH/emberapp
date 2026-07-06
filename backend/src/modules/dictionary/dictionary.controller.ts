import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  ParseIntPipe,
  UseGuards,
  UseInterceptors,
  UploadedFiles,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import {
  ApiBearerAuth,
  ApiConsumes,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { DictionaryService } from './dictionary.service';
import { CreateWordDto, UpdateWordDto } from './dto/word.dto';
import { ReorderDto } from '../../common/dto/reorder.dto';
import { JwtAuthGuard } from '../auth/guards/auth.guards';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ROLES } from '../../common/constants/roles';
import { AuthUser } from '../auth/types/auth-user.type';

const uploadInterceptor = FileFieldsInterceptor(
  [
    { name: 'image', maxCount: 1 },
    { name: 'audioEs', maxCount: 1 },
    { name: 'audioEmb', maxCount: 1 },
  ],
  { storage: memoryStorage() },
);

@ApiTags('dictionary')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('dictionary')
export class DictionaryController {
  constructor(private readonly dictionary: DictionaryService) {}

  @Get('categories')
  @ApiOperation({ summary: 'Categorías del diccionario' })
  listCategories() {
    return this.dictionary.listCategories();
  }

  @Get('categories/:categoryId/words')
  @ApiOperation({ summary: 'Palabras de una categoría' })
  @ApiQuery({ name: 'includeInactive', required: false })
  listWords(
    @Param('categoryId', ParseIntPipe) categoryId: number,
    @Query('includeInactive') includeInactive?: string,
  ) {
    return this.dictionary.listWords(
      categoryId,
      includeInactive === 'true',
    );
  }

  @Post('words')
  @Roles(ROLES.SUPERADMIN, ROLES.ADMIN)
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(uploadInterceptor)
  @ApiOperation({ summary: 'Crear palabra con imagen y audios' })
  createWord(
    @Body() dto: CreateWordDto,
    @UploadedFiles()
    files: {
      image?: Express.Multer.File[];
      audioEs?: Express.Multer.File[];
      audioEmb?: Express.Multer.File[];
    },
    @CurrentUser() user: AuthUser,
  ) {
    return this.dictionary.createWord(dto, files ?? {}, user.id);
  }

  @Get('words/:id')
  @ApiOperation({ summary: 'Detalle de palabra' })
  findWord(@Param('id', ParseIntPipe) id: number) {
    return this.dictionary.findWord(id);
  }

  @Patch('words/reorder')
  @Roles(ROLES.SUPERADMIN, ROLES.ADMIN)
  @ApiOperation({ summary: 'Reordenar palabras' })
  @ApiQuery({ name: 'categoryId', required: true, type: Number })
  reorderWords(
    @Query('categoryId', ParseIntPipe) categoryId: number,
    @Body() dto: ReorderDto,
  ) {
    return this.dictionary.reorderWords(categoryId, dto.ids);
  }

  @Patch('words/:id')
  @Roles(ROLES.SUPERADMIN, ROLES.ADMIN)
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(uploadInterceptor)
  @ApiOperation({ summary: 'Actualizar palabra' })
  updateWord(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateWordDto,
    @UploadedFiles()
    files: {
      image?: Express.Multer.File[];
      audioEs?: Express.Multer.File[];
      audioEmb?: Express.Multer.File[];
    },
    @CurrentUser() user: AuthUser,
  ) {
    return this.dictionary.updateWord(id, dto, files ?? {}, user.id);
  }

  @Delete('words/:id')
  @Roles(ROLES.SUPERADMIN, ROLES.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Eliminar palabra (lógico)' })
  removeWord(@Param('id', ParseIntPipe) id: number) {
    return this.dictionary.removeWord(id);
  }
}
