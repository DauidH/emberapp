import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { CategoryType, Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { ROLES, isAdminRole } from '../../common/constants/roles';
import { AuthUser } from '../auth/types/auth-user.type';
import {
  CreateClassDto,
  UpdateClassDto,
  AssignStudentsDto,
} from './dto/class.dto';

@Injectable()
export class ClassesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(actor: AuthUser) {
    const where: Prisma.ClassWhereInput = { isActive: true };

    if (actor.role === ROLES.TEACHER) {
      where.teacherId = actor.id;
    } else if (!isAdminRole(actor.role)) {
      throw new ForbiddenException('Sin permiso');
    }

    const items = await this.prisma.class.findMany({
      where,
      orderBy: { name: 'asc' },
      include: {
        teacher: { select: { id: true, name: true, email: true } },
        guideCategory: { select: { id: true, name: true } },
        _count: { select: { students: true } },
      },
    });

    return {
      data: items.map((c) => ({
        id: c.id,
        name: c.name,
        description: c.description,
        guideCategoryId: c.guideCategoryId,
        guideCategoryName: c.guideCategory?.name ?? null,
        teacher: c.teacher,
        studentCount: c._count.students,
        isActive: c.isActive,
      })),
    };
  }

  async findOne(id: number, actor: AuthUser) {
    const cls = await this.getClassOrThrow(id);
    this.assertCanAccessClass(cls.teacherId, actor);

    return {
      data: {
        id: cls.id,
        name: cls.name,
        description: cls.description,
        guideCategoryId: cls.guideCategoryId,
        teacherId: cls.teacherId,
        isActive: cls.isActive,
      },
    };
  }

  async create(dto: CreateClassDto, actor: AuthUser) {
    const teacherId = this.resolveTeacherId(actor, dto.teacherId);

    if (dto.guideCategoryId) {
      await this.validateGuideCategory(dto.guideCategoryId);
    }

    const cls = await this.prisma.class.create({
      data: {
        teacherId,
        name: dto.name,
        description: dto.description,
        guideCategoryId: dto.guideCategoryId,
      },
    });

    return { data: cls };
  }

  async update(id: number, dto: UpdateClassDto, actor: AuthUser) {
    const cls = await this.getClassOrThrow(id);
    this.assertCanManageClass(cls.teacherId, actor);

    if (dto.guideCategoryId) {
      await this.validateGuideCategory(dto.guideCategoryId);
    }

    const updated = await this.prisma.class.update({
      where: { id },
      data: dto,
    });
    return { data: updated };
  }

  async remove(id: number, actor: AuthUser) {
    const cls = await this.getClassOrThrow(id);
    this.assertCanManageClass(cls.teacherId, actor);
    await this.prisma.class.update({
      where: { id },
      data: { isActive: false },
    });
  }

  async listStudents(classId: number, actor: AuthUser) {
    const cls = await this.getClassOrThrow(classId);
    this.assertCanAccessClass(cls.teacherId, actor);

    const rows = await this.prisma.classStudent.findMany({
      where: { classId },
      include: {
        student: {
          select: { id: true, name: true, email: true, avatarUrl: true },
        },
      },
    });

    return { data: rows.map((r) => r.student) };
  }

  async assignStudents(
    classId: number,
    dto: AssignStudentsDto,
    actor: AuthUser,
  ) {
    const cls = await this.getClassOrThrow(classId);
    this.assertCanManageClass(cls.teacherId, actor);

    const students = await this.prisma.user.findMany({
      where: {
        id: { in: dto.studentIds },
        deletedAt: null,
        isActive: true,
        role: { name: ROLES.STUDENT },
      },
    });

    if (students.length !== dto.studentIds.length) {
      throw new BadRequestException('Algunos IDs no son estudiantes válidos');
    }

    await this.prisma.$transaction(
      dto.studentIds.map((studentId) =>
        this.prisma.classStudent.upsert({
          where: {
            classId_studentId: { classId, studentId },
          },
          create: { classId, studentId },
          update: {},
        }),
      ),
    );

    return this.listStudents(classId, actor);
  }

  async removeStudent(classId: number, studentId: number, actor: AuthUser) {
    const cls = await this.getClassOrThrow(classId);
    this.assertCanManageClass(cls.teacherId, actor);

    await this.prisma.classStudent.deleteMany({
      where: { classId, studentId },
    });
  }

  /** IDs de categorías de guías visibles para un estudiante. */
  async getGuideCategoryIdsForStudent(studentId: number): Promise<number[]> {
    const memberships = await this.prisma.classStudent.findMany({
      where: {
        studentId,
        class: { isActive: true, guideCategoryId: { not: null } },
      },
      select: { class: { select: { guideCategoryId: true } } },
    });

    const ids = memberships
      .map((m) => m.class.guideCategoryId)
      .filter((id): id is number => id != null);

    return [...new Set(ids)];
  }

  async isTeacherOfStudent(teacherId: number, studentId: number) {
    const link = await this.prisma.classStudent.findFirst({
      where: {
        studentId,
        class: { teacherId, isActive: true },
      },
    });
    return !!link;
  }

  async getTeachersForStudent(studentId: number) {
    const rows = await this.prisma.classStudent.findMany({
      where: { studentId, class: { isActive: true } },
      select: { class: { select: { teacherId: true } } },
    });
    return [...new Set(rows.map((r) => r.class.teacherId))];
  }

  private resolveTeacherId(actor: AuthUser, teacherIdFromDto?: number) {
    if (actor.role === ROLES.TEACHER) return actor.id;
    if (isAdminRole(actor.role)) {
      if (!teacherIdFromDto) {
        throw new BadRequestException(
          'teacherId es requerido al crear una clase como administrador',
        );
      }
      return teacherIdFromDto;
    }
    throw new ForbiddenException('Sin permiso para crear clases');
  }

  private assertCanAccessClass(teacherId: number, actor: AuthUser) {
    if (isAdminRole(actor.role)) return;
    if (actor.role === ROLES.TEACHER && actor.id === teacherId) return;
    throw new ForbiddenException('Sin acceso a esta clase');
  }

  private assertCanManageClass(teacherId: number, actor: AuthUser) {
    if (isAdminRole(actor.role)) return;
    if (actor.role === ROLES.TEACHER && actor.id === teacherId) return;
    throw new ForbiddenException('Sin permiso para gestionar esta clase');
  }

  private async getClassOrThrow(id: number) {
    const cls = await this.prisma.class.findUnique({ where: { id } });
    if (!cls || !cls.isActive) {
      throw new NotFoundException('Clase no encontrada');
    }
    return cls;
  }

  private async validateGuideCategory(categoryId: number) {
    const cat = await this.prisma.category.findFirst({
      where: {
        id: categoryId,
        type: CategoryType.guide,
        deletedAt: null,
      },
    });
    if (!cat) {
      throw new BadRequestException('Categoría de guías no válida');
    }
  }
}
