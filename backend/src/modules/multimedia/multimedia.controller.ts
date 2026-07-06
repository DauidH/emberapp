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
import { MultimediaService } from './multimedia.service';
import {
  CreateMediaContentDto,
  UpdateMediaContentDto,
} from './dto/media-content.dto';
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

@ApiTags('multimedia')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('multimedia')
export class MultimediaController {
  constructor(private readonly multimedia: MultimediaService) {}

  @Get('categories')
  @ApiOperation({ summary: 'Categorías multimedia' })
  listCategories() {
    return this.multimedia.listCategories();
  }

  @Get('contents')
  @ApiOperation({ summary: 'Listar contenidos multimedia' })
  @ApiQuery({ name: 'categoryId', required: false, type: Number })
  @ApiQuery({ name: 'includeInactive', required: false })
  listContents(
    @Query('categoryId') categoryId?: string,
    @Query('includeInactive') includeInactive?: string,
  ) {
    return this.multimedia.listContents(
      categoryId ? parseInt(categoryId, 10) : undefined,
      includeInactive === 'true',
    );
  }

  @Post('contents')
  @Roles(ROLES.SUPERADMIN, ROLES.ADMIN)
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(uploadInterceptor)
  @ApiOperation({ summary: 'Crear contenido con imagen y audios' })
  createContent(
    @Body() dto: CreateMediaContentDto,
    @UploadedFiles()
    files: {
      image?: Express.Multer.File[];
      audioEs?: Express.Multer.File[];
      audioEmb?: Express.Multer.File[];
    },
    @CurrentUser() user: AuthUser,
  ) {
    return this.multimedia.createContent(dto, files ?? {}, user.id);
  }

  @Get('contents/:id')
  @ApiOperation({ summary: 'Detalle de contenido' })
  findContent(@Param('id', ParseIntPipe) id: number) {
    return this.multimedia.findContent(id);
  }

  @Patch('contents/reorder')
  @Roles(ROLES.SUPERADMIN, ROLES.ADMIN)
  @ApiOperation({ summary: 'Reordenar contenidos' })
  @ApiQuery({ name: 'categoryId', required: false, type: Number })
  reorderContents(
    @Query('categoryId') categoryId: string | undefined,
    @Body() dto: ReorderDto,
  ) {
    const parsed =
      categoryId !== undefined && categoryId !== ''
        ? parseInt(categoryId, 10)
        : null;
    return this.multimedia.reorderContents(parsed, dto.ids);
  }

  @Patch('contents/:id')
  @Roles(ROLES.SUPERADMIN, ROLES.ADMIN)
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(uploadInterceptor)
  @ApiOperation({ summary: 'Actualizar contenido' })
  updateContent(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateMediaContentDto,
    @UploadedFiles()
    files: {
      image?: Express.Multer.File[];
      audioEs?: Express.Multer.File[];
      audioEmb?: Express.Multer.File[];
    },
    @CurrentUser() user: AuthUser,
  ) {
    return this.multimedia.updateContent(id, dto, files ?? {}, user.id);
  }

  @Delete('contents/:id')
  @Roles(ROLES.SUPERADMIN, ROLES.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Eliminar contenido (lógico)' })
  removeContent(@Param('id', ParseIntPipe) id: number) {
    return this.multimedia.removeContent(id);
  }
}
