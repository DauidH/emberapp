import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  ParseIntPipe,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { GuidesService } from './guides.service';
import {
  SyncGuidesDto,
  UpdateGuideDto,
  UpdateGuideCategoryDriveDto,
} from './dto/guide.dto';
import { JwtAuthGuard } from '../auth/guards/auth.guards';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ROLES } from '../../common/constants/roles';
import { AuthUser } from '../auth/types/auth-user.type';

@ApiTags('guides')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('guides')
export class GuidesController {
  constructor(private readonly guides: GuidesService) {}

  @Get('mine')
  @Roles(ROLES.STUDENT)
  @ApiOperation({ summary: 'Guías visibles para el estudiante' })
  listMine(@CurrentUser() user: AuthUser) {
    return this.guides.listForStudent(user);
  }

  @Post('sync')
  @Roles(ROLES.SUPERADMIN, ROLES.ADMIN, ROLES.TEACHER)
  @ApiOperation({ summary: 'Sincronizar guías desde Google Drive' })
  sync(@Body() dto: SyncGuidesDto, @CurrentUser() user: AuthUser) {
    return this.guides.sync(dto.categoryId, user);
  }

  @Patch('categories/:categoryId/drive')
  @Roles(ROLES.SUPERADMIN, ROLES.ADMIN, ROLES.TEACHER)
  @ApiOperation({ summary: 'Configurar carpetas Drive de una categoría' })
  updateDrive(
    @Param('categoryId', ParseIntPipe) categoryId: number,
    @Body() dto: UpdateGuideCategoryDriveDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.guides.updateCategoryDrive(
      categoryId,
      dto.driveFolderId,
      dto.driveSubmissionsFolderId,
      user,
    );
  }

  @Get('categories/:categoryId')
  @ApiOperation({ summary: 'Guías de una categoría' })
  listByCategory(
    @Param('categoryId', ParseIntPipe) categoryId: number,
    @CurrentUser() user: AuthUser,
  ) {
    return this.guides.listByCategory(categoryId, user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detalle de guía' })
  findOne(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthUser) {
    return this.guides.findOne(id, user);
  }

  @Patch(':id')
  @Roles(ROLES.SUPERADMIN, ROLES.ADMIN, ROLES.TEACHER)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateGuideDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.guides.update(id, dto, user);
  }

  @Delete(':id')
  @Roles(ROLES.SUPERADMIN, ROLES.ADMIN, ROLES.TEACHER)
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthUser) {
    return this.guides.deactivate(id, user);
  }
}
