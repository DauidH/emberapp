import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import * as argon2 from 'argon2';
import { PrismaService } from '../../database/prisma.service';
import { ROLES, VISIBLE_ROLES } from '../../common/constants/roles';
import { AuthUser } from '../auth/types/auth-user.type';
import { CreateUserDto, UpdateUserDto } from './dto/user.dto';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(page = 1, limit = 20, search?: string) {
    const skip = (page - 1) * limit;
    const where = {
      deletedAt: null,
      role: { name: { in: VISIBLE_ROLES } },
      ...(search
        ? {
            OR: [
              { email: { contains: search } },
              { name: { contains: search } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { role: true },
        omit: { passwordHash: true },
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      data: items.map((u) => this.sanitize(u)),
      meta: { page, limit, total },
    };
  }

  async listStudents(search?: string, limit = 100) {
    const items = await this.prisma.user.findMany({
      where: {
        deletedAt: null,
        isActive: true,
        role: { name: ROLES.STUDENT },
        ...(search
          ? {
              OR: [
                { email: { contains: search } },
                { name: { contains: search } },
              ],
            }
          : {}),
      },
      take: limit,
      orderBy: { name: 'asc' },
      include: { role: true },
      omit: { passwordHash: true },
    });

    return { data: items.map((u) => this.sanitize(u)) };
  }

  async findOne(id: number) {
    const user = await this.prisma.user.findFirst({
      where: {
        id,
        deletedAt: null,
        role: { name: { in: VISIBLE_ROLES } },
      },
      include: { role: true },
      omit: { passwordHash: true },
    });

    if (!user) {
      throw new NotFoundException('Usuario no encontrado');
    }

    return { data: this.sanitize(user) };
  }

  async create(dto: CreateUserDto, actor: AuthUser) {
    this.assertCanManageUsers(actor);

    const role = await this.prisma.role.findUnique({ where: { id: dto.roleId } });
    if (!role || role.name === ROLES.SUPERADMIN) {
      throw new ForbiddenException('Rol no asignable');
    }

    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (existing) {
      throw new ConflictException('El email ya está registrado');
    }

    const passwordHash = dto.password
      ? await argon2.hash(dto.password)
      : undefined;

    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        name: dto.name,
        roleId: dto.roleId,
        passwordHash,
      },
      include: { role: true },
      omit: { passwordHash: true },
    });

    return { data: this.sanitize(user) };
  }

  async update(id: number, dto: UpdateUserDto, actor: AuthUser) {
    this.assertCanManageUsers(actor);

    const existing = await this.prisma.user.findFirst({
      where: {
        id,
        deletedAt: null,
        role: { name: { in: VISIBLE_ROLES } },
      },
    });

    if (!existing) {
      throw new NotFoundException('Usuario no encontrado');
    }

    if (dto.roleId) {
      const role = await this.prisma.role.findUnique({
        where: { id: dto.roleId },
      });
      if (!role || role.name === ROLES.SUPERADMIN) {
        throw new ForbiddenException('Rol no asignable');
      }
    }

    const passwordHash = dto.password
      ? await argon2.hash(dto.password)
      : undefined;

    const user = await this.prisma.user.update({
      where: { id },
      data: {
        email: dto.email,
        name: dto.name,
        roleId: dto.roleId,
        isActive: dto.isActive,
        passwordHash,
      },
      include: { role: true },
      omit: { passwordHash: true },
    });

    return { data: this.sanitize(user) };
  }

  async remove(id: number, actor: AuthUser) {
    this.assertCanManageUsers(actor);

    const existing = await this.prisma.user.findFirst({
      where: {
        id,
        deletedAt: null,
        role: { name: { in: VISIBLE_ROLES } },
      },
    });

    if (!existing) {
      throw new NotFoundException('Usuario no encontrado');
    }

    await this.prisma.user.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false },
    });
  }

  getDashboard(user: AuthUser) {
    return {
      data: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        message: `Bienvenido a EmberApp, ${user.name}`,
      },
    };
  }

  private assertCanManageUsers(actor: AuthUser) {
    const allowed: AuthUser['role'][] = [ROLES.SUPERADMIN, ROLES.ADMIN];
    if (!allowed.includes(actor.role)) {
      throw new ForbiddenException('No tienes permiso para gestionar usuarios');
    }
  }

  private sanitize(user: {
    id: number;
    email: string;
    name: string;
    avatarUrl: string | null;
    isActive: boolean;
    role: { id: number; name: string; description: string | null };
    createdAt: Date;
    lastLoginAt: Date | null;
  }) {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      avatarUrl: user.avatarUrl,
      isActive: user.isActive,
      role: user.role,
      createdAt: user.createdAt,
      lastLoginAt: user.lastLoginAt,
    };
  }
}
