import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { ROLES } from '../../common/constants/roles';
import { AuthUser } from '../auth/types/auth-user.type';
import {
  CreateGameDto,
  UpdateGameDto,
  SubmitScoreDto,
} from './dto/game.dto';

@Injectable()
export class GamesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(includeInactive = false) {
    const items = await this.prisma.game.findMany({
      where: includeInactive ? {} : { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
    return { data: items.map((g) => this.serialize(g)) };
  }

  async findOne(id: number) {
    const game = await this.prisma.game.findUnique({ where: { id } });
    if (!game || !game.isActive) {
      throw new NotFoundException('Juego no encontrado');
    }
    return { data: this.serialize(game) };
  }

  async findOneAdmin(id: number) {
    const game = await this.prisma.game.findUnique({ where: { id } });
    if (!game) throw new NotFoundException('Juego no encontrado');
    return { data: this.serialize(game) };
  }

  async create(dto: CreateGameDto) {
    const existing = await this.prisma.game.findUnique({
      where: { code: dto.code },
    });
    if (existing) {
      throw new ConflictException('Ya existe un juego con ese código');
    }

    const maxOrder = await this.prisma.game.aggregate({
      _max: { sortOrder: true },
    });

    const game = await this.prisma.game.create({
      data: {
        code: dto.code,
        name: dto.name,
        description: dto.description,
        config: (dto.config ?? undefined) as Prisma.InputJsonValue | undefined,
        sortOrder: dto.sortOrder ?? (maxOrder._max.sortOrder ?? 0) + 1,
      },
    });

    return { data: this.serialize(game) };
  }

  async update(id: number, dto: UpdateGameDto) {
    await this.ensureExists(id);
    const game = await this.prisma.game.update({
      where: { id },
      data: {
        ...dto,
        config: dto.config as Prisma.InputJsonValue | undefined,
      },
    });
    return { data: this.serialize(game) };
  }

  async remove(id: number) {
    await this.ensureExists(id);
    await this.prisma.game.update({
      where: { id },
      data: { isActive: false },
    });
  }

  async submitScore(gameId: number, dto: SubmitScoreDto, actor: AuthUser) {
    if (actor.role !== ROLES.STUDENT) {
      throw new ForbiddenException('Solo estudiantes pueden registrar puntajes');
    }

    const game = await this.prisma.game.findFirst({
      where: { id: gameId, isActive: true },
    });
    if (!game) throw new NotFoundException('Juego no encontrado');

    const record = await this.prisma.gameScore.create({
      data: {
        gameId,
        studentId: actor.id,
        score: dto.score,
        details: (dto.details ?? undefined) as Prisma.InputJsonValue | undefined,
      },
    });

    return {
      data: {
        id: record.id,
        score: record.score,
        playedAt: record.playedAt,
      },
    };
  }

  async listMyScores(gameId: number, actor: AuthUser) {
    if (actor.role !== ROLES.STUDENT) {
      throw new ForbiddenException('Solo estudiantes tienen historial propio');
    }

    await this.ensureGameActive(gameId);

    const scores = await this.prisma.gameScore.findMany({
      where: { gameId, studentId: actor.id },
      orderBy: { playedAt: 'desc' },
      take: 50,
    });

    return {
      data: scores.map((s) => ({
        id: s.id,
        score: s.score,
        details: s.details,
        playedAt: s.playedAt,
      })),
    };
  }

  async getLeaderboard(gameId: number, limit = 20) {
    await this.ensureGameActive(gameId);

    const aggregates = await this.prisma.gameScore.groupBy({
      by: ['studentId'],
      where: { gameId },
      _max: { score: true },
      _count: { id: true },
      orderBy: { _max: { score: 'desc' } },
      take: limit,
    });

    if (aggregates.length === 0) {
      return { data: [] };
    }

    const studentIds = aggregates.map((a) => a.studentId);
    const students = await this.prisma.user.findMany({
      where: { id: { in: studentIds } },
      select: { id: true, name: true },
    });
    const nameById = new Map(students.map((s) => [s.id, s.name]));

    return {
      data: aggregates.map((row, index) => ({
        rank: index + 1,
        studentId: row.studentId,
        studentName: nameById.get(row.studentId) ?? 'Estudiante',
        bestScore: row._max.score ?? 0,
        attempts: row._count.id,
      })),
    };
  }

  private async ensureExists(id: number) {
    const game = await this.prisma.game.findUnique({ where: { id } });
    if (!game) throw new NotFoundException('Juego no encontrado');
    return game;
  }

  private async ensureGameActive(id: number) {
    const game = await this.prisma.game.findFirst({
      where: { id, isActive: true },
    });
    if (!game) throw new NotFoundException('Juego no encontrado');
    return game;
  }

  private serialize(game: {
    id: number;
    code: string;
    name: string;
    description: string | null;
    config: unknown;
    isActive: boolean;
    sortOrder: number;
    createdAt: Date;
    updatedAt: Date;
  }) {
    return {
      id: game.id,
      code: game.code,
      name: game.name,
      description: game.description,
      config: game.config,
      isActive: game.isActive,
      sortOrder: game.sortOrder,
      createdAt: game.createdAt,
      updatedAt: game.updatedAt,
    };
  }
}
