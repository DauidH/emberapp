import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { CategoryType } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { DriveService } from '../../integrations/google-drive/drive.service';
import { ClassesService } from '../classes/classes.service';
import { ROLES, isStaffRole } from '../../common/constants/roles';
import { AuthUser } from '../auth/types/auth-user.type';
import { UpdateGuideDto } from './dto/guide.dto';

@Injectable()
export class GuidesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly drive: DriveService,
    private readonly classes: ClassesService,
  ) {}

  async listByCategory(categoryId: number, actor: AuthUser) {
    await this.assertCanViewCategory(categoryId, actor);

    const guides = await this.prisma.guide.findMany({
      where: { categoryId, isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { title: 'asc' }],
    });

    return { data: guides.map((g) => this.serialize(g)) };
  }

  async listForStudent(actor: AuthUser) {
    const categoryIds = await this.classes.getGuideCategoryIdsForStudent(
      actor.id,
    );

    if (categoryIds.length === 0) {
      return { data: [] };
    }

    const guides = await this.prisma.guide.findMany({
      where: {
        categoryId: { in: categoryIds },
        isActive: true,
      },
      orderBy: [{ sortOrder: 'asc' }, { title: 'asc' }],
      include: { category: { select: { id: true, name: true } } },
    });

    return {
      data: guides.map((g) => ({
        ...this.serialize(g),
        categoryName: g.category.name,
      })),
    };
  }

  async findOne(id: number, actor: AuthUser) {
    const guide = await this.prisma.guide.findUnique({
      where: { id },
      include: { category: true },
    });
    if (!guide || !guide.isActive) {
      throw new NotFoundException('Guía no encontrada');
    }

    await this.assertCanViewCategory(guide.categoryId, actor);

    return { data: this.serialize(guide) };
  }

  async sync(categoryId: number, actor: AuthUser) {
    this.assertCanManageGuides(actor);

    const category = await this.prisma.category.findFirst({
      where: {
        id: categoryId,
        type: CategoryType.guide,
        deletedAt: null,
      },
    });

    if (!category) {
      throw new NotFoundException('Categoría de guías no encontrada');
    }
    if (!category.driveFolderId) {
      throw new BadRequestException(
        'La categoría no tiene carpeta de Drive configurada',
      );
    }

    const files = await this.drive.listFiles(category.driveFolderId);
    const now = new Date();
    let created = 0;
    let updated = 0;

    for (const file of files) {
      const existing = await this.prisma.guide.findUnique({
        where: {
          categoryId_driveFileId: {
            categoryId,
            driveFileId: file.id,
          },
        },
      });

      const data = {
        title: file.name.replace(/\.[^.]+$/, ''),
        fileName: file.name,
        mimeType: file.mimeType,
        webViewLink: file.webViewLink ?? null,
        downloadLink: file.webContentLink ?? null,
        thumbnailLink: file.thumbnailLink ?? null,
        sizeBytes: file.size ? BigInt(file.size) : null,
        isActive: true,
        syncedAt: now,
      };

      if (existing) {
        await this.prisma.guide.update({
          where: { id: existing.id },
          data,
        });
        updated++;
      } else {
        await this.prisma.guide.create({
          data: {
            categoryId,
            driveFileId: file.id,
            ...data,
          },
        });
        created++;
      }
    }

    const driveIds = new Set(files.map((f) => f.id));
    const existingGuides = await this.prisma.guide.findMany({
      where: { categoryId, isActive: true },
    });
    let deactivated = 0;
    for (const g of existingGuides) {
      if (!driveIds.has(g.driveFileId)) {
        await this.prisma.guide.update({
          where: { id: g.id },
          data: { isActive: false },
        });
        deactivated++;
      }
    }

    return {
      data: {
        created,
        updated,
        deactivated,
        total: files.length,
      },
    };
  }

  async update(id: number, dto: UpdateGuideDto, actor: AuthUser) {
    this.assertCanManageGuides(actor);
    const guide = await this.prisma.guide.findUnique({ where: { id } });
    if (!guide) throw new NotFoundException('Guía no encontrada');

    const updated = await this.prisma.guide.update({
      where: { id },
      data: dto,
    });
    return { data: this.serialize(updated) };
  }

  async deactivate(id: number, actor: AuthUser) {
    this.assertCanManageGuides(actor);
    await this.prisma.guide.update({
      where: { id },
      data: { isActive: false },
    });
  }

  async updateCategoryDrive(
    categoryId: number,
    driveFolderId?: string,
    driveSubmissionsFolderId?: string,
    actor?: AuthUser,
  ) {
    if (actor) this.assertCanManageGuides(actor);

    const category = await this.prisma.category.findFirst({
      where: { id: categoryId, type: CategoryType.guide, deletedAt: null },
    });
    if (!category) throw new NotFoundException('Categoría no encontrada');

    const data: Record<string, string | null> = {};
    if (driveFolderId !== undefined) {
      const folder = await this.drive.validateFolder(driveFolderId);
      data.driveFolderId = folder.id;
    }
    if (driveSubmissionsFolderId !== undefined) {
      const folder = await this.drive.validateFolder(driveSubmissionsFolderId);
      data.driveSubmissionsFolderId = folder.id;
    }

    const updated = await this.prisma.category.update({
      where: { id: categoryId },
      data,
    });

    return {
      data: {
        id: updated.id,
        driveFolderId: updated.driveFolderId,
        driveSubmissionsFolderId: updated.driveSubmissionsFolderId,
      },
    };
  }

  private async assertCanViewCategory(categoryId: number, actor: AuthUser) {
    if (isStaffRole(actor.role)) {
      return;
    }
    if (actor.role === ROLES.STUDENT) {
      const allowed = await this.classes.getGuideCategoryIdsForStudent(
        actor.id,
      );
      if (!allowed.includes(categoryId)) {
        throw new ForbiddenException('No tienes acceso a estas guías');
      }
      return;
    }
    throw new ForbiddenException('Sin permiso');
  }

  private assertCanManageGuides(actor: AuthUser) {
    if (!isStaffRole(actor.role)) {
      throw new ForbiddenException('Sin permiso para gestionar guías');
    }
  }

  private serialize(guide: {
    id: number;
    categoryId: number;
    title: string;
    description: string | null;
    driveFileId: string;
    fileName: string;
    mimeType: string;
    webViewLink: string | null;
    downloadLink: string | null;
    thumbnailLink: string | null;
    sizeBytes: bigint | null;
    sortOrder: number;
    isActive: boolean;
    syncedAt: Date | null;
    createdAt: Date;
  }) {
    return {
      id: guide.id,
      categoryId: guide.categoryId,
      title: guide.title,
      description: guide.description,
      driveFileId: guide.driveFileId,
      fileName: guide.fileName,
      mimeType: guide.mimeType,
      webViewLink: guide.webViewLink,
      downloadLink: guide.downloadLink,
      thumbnailLink: guide.thumbnailLink,
      sizeBytes: guide.sizeBytes ? Number(guide.sizeBytes) : null,
      sortOrder: guide.sortOrder,
      isActive: guide.isActive,
      syncedAt: guide.syncedAt,
      createdAt: guide.createdAt,
    };
  }
}
