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
import { ClassesService } from './classes.service';
import {
  CreateClassDto,
  UpdateClassDto,
  AssignStudentsDto,
} from './dto/class.dto';
import { JwtAuthGuard } from '../auth/guards/auth.guards';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ROLES } from '../../common/constants/roles';
import { AuthUser } from '../auth/types/auth-user.type';

@ApiTags('classes')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('classes')
export class ClassesController {
  constructor(private readonly classes: ClassesService) {}

  @Get()
  @Roles(ROLES.SUPERADMIN, ROLES.ADMIN, ROLES.TEACHER)
  @ApiOperation({ summary: 'Listar clases' })
  findAll(@CurrentUser() user: AuthUser) {
    return this.classes.findAll(user);
  }

  @Post()
  @Roles(ROLES.SUPERADMIN, ROLES.ADMIN, ROLES.TEACHER)
  @ApiOperation({ summary: 'Crear clase' })
  create(@Body() dto: CreateClassDto, @CurrentUser() user: AuthUser) {
    return this.classes.create(dto, user);
  }

  @Get(':id')
  @Roles(ROLES.SUPERADMIN, ROLES.ADMIN, ROLES.TEACHER)
  findOne(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthUser) {
    return this.classes.findOne(id, user);
  }

  @Patch(':id')
  @Roles(ROLES.SUPERADMIN, ROLES.ADMIN, ROLES.TEACHER)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateClassDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.classes.update(id, dto, user);
  }

  @Delete(':id')
  @Roles(ROLES.SUPERADMIN, ROLES.ADMIN, ROLES.TEACHER)
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthUser) {
    return this.classes.remove(id, user);
  }

  @Get(':id/students')
  @Roles(ROLES.SUPERADMIN, ROLES.ADMIN, ROLES.TEACHER)
  listStudents(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUser,
  ) {
    return this.classes.listStudents(id, user);
  }

  @Post(':id/students')
  @Roles(ROLES.SUPERADMIN, ROLES.ADMIN, ROLES.TEACHER)
  assignStudents(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AssignStudentsDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.classes.assignStudents(id, dto, user);
  }

  @Delete(':id/students/:studentId')
  @Roles(ROLES.SUPERADMIN, ROLES.ADMIN, ROLES.TEACHER)
  @HttpCode(HttpStatus.NO_CONTENT)
  removeStudent(
    @Param('id', ParseIntPipe) id: number,
    @Param('studentId', ParseIntPipe) studentId: number,
    @CurrentUser() user: AuthUser,
  ) {
    return this.classes.removeStudent(id, studentId, user);
  }
}
