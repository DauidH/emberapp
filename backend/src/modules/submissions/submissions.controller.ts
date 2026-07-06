import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  ParseIntPipe,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SubmissionsService } from './submissions.service';
import { GradeSubmissionDto, CommentSubmissionDto } from './dto/submission.dto';
import { JwtAuthGuard } from '../auth/guards/auth.guards';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ROLES } from '../../common/constants/roles';
import { AuthUser } from '../auth/types/auth-user.type';

@ApiTags('submissions')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller()
export class SubmissionsController {
  constructor(private readonly submissions: SubmissionsService) {}

  @Post('guides/:guideId/submissions')
  @Roles(ROLES.STUDENT)
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file', { storage: memoryStorage() }))
  @ApiOperation({ summary: 'Estudiante entrega respuesta a una guía' })
  submit(
    @Param('guideId', ParseIntPipe) guideId: number,
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: AuthUser,
  ) {
    if (!file) throw new BadRequestException('Archivo requerido');
    return this.submissions.submit(guideId, file, user);
  }

  @Get('guides/:guideId/submissions')
  @Roles(ROLES.SUPERADMIN, ROLES.ADMIN, ROLES.TEACHER)
  @ApiOperation({ summary: 'Entregas de una guía (docente/admin)' })
  listByGuide(
    @Param('guideId', ParseIntPipe) guideId: number,
    @CurrentUser() user: AuthUser,
  ) {
    return this.submissions.listByGuide(guideId, user);
  }

  @Get('submissions/mine')
  @Roles(ROLES.STUDENT)
  @ApiOperation({ summary: 'Mis entregas' })
  listMine(@CurrentUser() user: AuthUser) {
    return this.submissions.listMine(user);
  }

  @Get('submissions/:id')
  @ApiOperation({ summary: 'Detalle de entrega' })
  findOne(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthUser) {
    return this.submissions.findOne(id, user);
  }

  @Post('submissions/:id/grade')
  @Roles(ROLES.SUPERADMIN, ROLES.ADMIN, ROLES.TEACHER)
  @ApiOperation({ summary: 'Calificar entrega' })
  grade(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: GradeSubmissionDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.submissions.grade(id, dto, user);
  }

  @Get('submissions/:id/comments')
  @ApiOperation({ summary: 'Comentarios de una entrega' })
  listComments(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUser,
  ) {
    return this.submissions.listComments(id, user);
  }

  @Post('submissions/:id/comments')
  @ApiOperation({ summary: 'Comentar una entrega' })
  comment(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CommentSubmissionDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.submissions.addComment(id, dto, user);
  }
}
