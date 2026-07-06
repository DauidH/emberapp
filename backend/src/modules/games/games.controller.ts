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
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { GamesService } from './games.service';
import { CreateGameDto, UpdateGameDto, SubmitScoreDto } from './dto/game.dto';
import { JwtAuthGuard } from '../auth/guards/auth.guards';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ROLES } from '../../common/constants/roles';
import { AuthUser } from '../auth/types/auth-user.type';

@ApiTags('games')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('games')
export class GamesController {
  constructor(private readonly games: GamesService) {}

  @Get()
  @ApiOperation({ summary: 'Listar juegos activos' })
  @ApiQuery({ name: 'includeInactive', required: false })
  findAll(@Query('includeInactive') includeInactive?: string) {
    return this.games.findAll(includeInactive === 'true');
  }

  @Post()
  @Roles(ROLES.SUPERADMIN, ROLES.ADMIN)
  @ApiOperation({ summary: 'Registrar juego' })
  create(@Body() dto: CreateGameDto) {
    return this.games.create(dto);
  }

  @Get(':id/leaderboard')
  @ApiOperation({ summary: 'Ranking del juego (mejor puntaje por estudiante)' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  leaderboard(
    @Param('id', ParseIntPipe) id: number,
    @Query('limit') limit?: string,
  ) {
    return this.games.getLeaderboard(
      id,
      limit ? parseInt(limit, 10) : 20,
    );
  }

  @Get(':id/scores/mine')
  @Roles(ROLES.STUDENT)
  @ApiOperation({ summary: 'Mis puntajes en un juego' })
  myScores(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUser,
  ) {
    return this.games.listMyScores(id, user);
  }

  @Post(':id/scores')
  @Roles(ROLES.STUDENT)
  @ApiOperation({ summary: 'Registrar puntaje de sesión' })
  submitScore(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: SubmitScoreDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.games.submitScore(id, dto, user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detalle de juego' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.games.findOne(id);
  }

  @Patch(':id')
  @Roles(ROLES.SUPERADMIN, ROLES.ADMIN)
  @ApiOperation({ summary: 'Actualizar juego' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateGameDto,
  ) {
    return this.games.update(id, dto);
  }

  @Delete(':id')
  @Roles(ROLES.SUPERADMIN, ROLES.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Desactivar juego' })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.games.remove(id);
  }
}
