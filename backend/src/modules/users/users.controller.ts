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
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/guards/auth.guards';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ROLES } from '../../common/constants/roles';
import { AuthUser } from '../auth/types/auth-user.type';
import { CreateUserDto, UpdateUserDto } from './dto/user.dto';

@ApiTags('users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @Roles(ROLES.SUPERADMIN, ROLES.ADMIN)
  @ApiOperation({ summary: 'Listar usuarios (sin superadmin)' })
  findAll(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
  ) {
    return this.usersService.findAll(
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 20,
      search,
    );
  }

  @Get('me/dashboard')
  @ApiOperation({ summary: 'Resumen del usuario actual' })
  dashboard(@CurrentUser() user: AuthUser) {
    return this.usersService.getDashboard(user);
  }

  @Post()
  @Roles(ROLES.SUPERADMIN, ROLES.ADMIN)
  @ApiOperation({ summary: 'Crear usuario' })
  create(@Body() dto: CreateUserDto, @CurrentUser() user: AuthUser) {
    return this.usersService.create(dto, user);
  }

  @Get('students')
  @Roles(ROLES.SUPERADMIN, ROLES.ADMIN, ROLES.TEACHER)
  @ApiOperation({ summary: 'Listar estudiantes (asignación a clases)' })
  listStudents(
    @Query('search') search?: string,
    @Query('limit') limit?: string,
  ) {
    return this.usersService.listStudents(
      search,
      limit ? parseInt(limit, 10) : 100,
    );
  }

  @Get(':id')
  @Roles(ROLES.SUPERADMIN, ROLES.ADMIN)
  @ApiOperation({ summary: 'Detalle de usuario' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.findOne(id);
  }

  @Patch(':id')
  @Roles(ROLES.SUPERADMIN, ROLES.ADMIN)
  @ApiOperation({ summary: 'Actualizar usuario' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateUserDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.usersService.update(id, dto, user);
  }

  @Delete(':id')
  @Roles(ROLES.SUPERADMIN, ROLES.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Desactivar usuario (borrado lógico)' })
  remove(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthUser) {
    return this.usersService.remove(id, user);
  }
}
