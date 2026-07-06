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
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { CategoryType } from '@prisma/client';
import { CategoriesService } from './categories.service';
import { CreateCategoryDto, UpdateCategoryDto } from './dto/category.dto';
import { ReorderDto } from '../../common/dto/reorder.dto';
import { JwtAuthGuard } from '../auth/guards/auth.guards';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { ROLES } from '../../common/constants/roles';

@ApiTags('categories')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('categories')
export class CategoriesController {
  constructor(private readonly categories: CategoriesService) {}

  @Get()
  @ApiOperation({ summary: 'Listar categorías por tipo' })
  @ApiQuery({ name: 'type', enum: CategoryType, required: false })
  @ApiQuery({ name: 'includeInactive', required: false, type: Boolean })
  findAll(
    @Query('type') type?: CategoryType,
    @Query('includeInactive') includeInactive?: string,
  ) {
    return this.categories.findAll(
      type,
      includeInactive === 'true',
    );
  }

  @Post()
  @Roles(ROLES.SUPERADMIN, ROLES.ADMIN)
  @ApiOperation({ summary: 'Crear categoría' })
  create(@Body() dto: CreateCategoryDto) {
    return this.categories.create(dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detalle de categoría' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.categories.findOne(id);
  }

  @Patch('reorder')
  @Roles(ROLES.SUPERADMIN, ROLES.ADMIN)
  @ApiOperation({ summary: 'Reordenar categorías' })
  @ApiQuery({ name: 'type', enum: CategoryType, required: true })
  reorder(
    @Query('type') type: CategoryType,
    @Body() dto: ReorderDto,
  ) {
    return this.categories.reorder(type, dto.ids);
  }

  @Patch(':id/toggle')
  @Roles(ROLES.SUPERADMIN, ROLES.ADMIN)
  @ApiOperation({ summary: 'Activar/desactivar categoría' })
  toggle(@Param('id', ParseIntPipe) id: number) {
    return this.categories.toggle(id);
  }

  @Patch(':id')
  @Roles(ROLES.SUPERADMIN, ROLES.ADMIN)
  @ApiOperation({ summary: 'Actualizar categoría' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateCategoryDto,
  ) {
    return this.categories.update(id, dto);
  }

  @Delete(':id')
  @Roles(ROLES.SUPERADMIN, ROLES.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Eliminar categoría (lógico)' })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.categories.remove(id);
  }
}
