import {
  Controller,
  Post,
  Get,
  Delete,
  Param,
  ParseIntPipe,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  HttpCode,
  HttpStatus,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { MediaKind } from '@prisma/client';
import { StorageService } from './storage.service';
import { JwtAuthGuard } from '../../modules/auth/guards/auth.guards';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ROLES } from '../../common/constants/roles';
import { AuthUser } from '../../modules/auth/types/auth-user.type';

@ApiTags('media')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('media')
export class MediaController {
  constructor(private readonly storage: StorageService) {}

  @Post('upload')
  @Roles(ROLES.SUPERADMIN, ROLES.ADMIN)
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file', { storage: memoryStorage() }))
  @ApiOperation({ summary: 'Subir imagen o audio al servidor' })
  async upload(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: AuthUser,
  ) {
    if (!file) throw new BadRequestException('Campo "file" requerido');
    const kind = file.mimetype.startsWith('audio/') ? MediaKind.audio : MediaKind.image;
    const data = await this.storage.saveUploadedFile(file, kind, user.id);
    return { data };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Metadatos de un archivo' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.storage.findAsset(id);
  }

  @Delete(':id')
  @Roles(ROLES.SUPERADMIN, ROLES.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Eliminar archivo del servidor' })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.storage.deleteAsset(id);
  }
}
