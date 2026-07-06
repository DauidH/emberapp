import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { CategoryType, MediaKind, Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { StorageService } from '../../integrations/storage/storage.service';
import { CategoriesService } from '../categories/categories.service';
import {
  CreateMediaContentDto,
  UpdateMediaContentDto,
} from './dto/media-content.dto';

const contentInclude = {
  image: true,
  audioEs: true,
  audioEmb: true,
  category: true,
} as const;

@Injectable()
export class MultimediaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly categories: CategoriesService,
  ) {}

  async listCategories() {
    return this.categories.findAll(CategoryType.multimedia);
  }

  async listContents(categoryId?: number, includeInactive = false) {
    if (categoryId !== undefined) {
      await this.ensureMultimediaCategory(categoryId);
    }

    const where: Prisma.MediaContentWhereInput = {
      deletedAt: null,
      ...(!includeInactive ? { isActive: true } : {}),
      ...(categoryId !== undefined ? { categoryId } : {}),
    };

    const items = await this.prisma.mediaContent.findMany({
      where,
      orderBy: [{ sortOrder: 'asc' }, { title: 'asc' }],
      include: contentInclude,
    });

    return { data: items.map((item) => this.serialize(item)) };
  }

  async findContent(id: number) {
    const item = await this.prisma.mediaContent.findFirst({
      where: { id, deletedAt: null },
      include: contentInclude,
    });
    if (!item) throw new NotFoundException('Contenido no encontrado');
    return { data: this.serialize(item) };
  }

  async createContent(
    dto: CreateMediaContentDto,
    files: {
      image?: Express.Multer.File[];
      audioEs?: Express.Multer.File[];
      audioEmb?: Express.Multer.File[];
    },
    userId: number,
  ) {
    if (dto.categoryId !== undefined) {
      await this.ensureMultimediaCategory(dto.categoryId);
    }

    const maxOrder = await this.prisma.mediaContent.aggregate({
      where: {
        categoryId: dto.categoryId ?? null,
        deletedAt: null,
      },
      _max: { sortOrder: true },
    });

    let imageAssetId: number | undefined;
    let audioEsAssetId: number | undefined;
    let audioEmbAssetId: number | undefined;

    if (files.image?.[0]) {
      const asset = await this.storage.saveUploadedFile(
        files.image[0],
        MediaKind.image,
        userId,
      );
      imageAssetId = asset.id;
    }
    if (files.audioEs?.[0]) {
      const asset = await this.storage.saveUploadedFile(
        files.audioEs[0],
        MediaKind.audio,
        userId,
      );
      audioEsAssetId = asset.id;
    }
    if (files.audioEmb?.[0]) {
      const asset = await this.storage.saveUploadedFile(
        files.audioEmb[0],
        MediaKind.audio,
        userId,
      );
      audioEmbAssetId = asset.id;
    }

    const item = await this.prisma.mediaContent.create({
      data: {
        categoryId: dto.categoryId,
        title: dto.title,
        textEs: dto.textEs,
        textEmb: dto.textEmb,
        sortOrder: dto.sortOrder ?? (maxOrder._max.sortOrder ?? 0) + 1,
        imageAssetId,
        audioEsAssetId,
        audioEmbAssetId,
      },
      include: contentInclude,
    });

    return { data: this.serialize(item) };
  }

  async updateContent(
    id: number,
    dto: UpdateMediaContentDto,
    files: {
      image?: Express.Multer.File[];
      audioEs?: Express.Multer.File[];
      audioEmb?: Express.Multer.File[];
    },
    userId: number,
  ) {
    const existing = await this.prisma.mediaContent.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) throw new NotFoundException('Contenido no encontrado');

    if (dto.categoryId !== undefined) {
      await this.ensureMultimediaCategory(dto.categoryId);
    }

    const data: Record<string, unknown> = { ...dto };

    if (files.image?.[0]) {
      const asset = await this.storage.saveUploadedFile(
        files.image[0],
        MediaKind.image,
        userId,
      );
      data.imageAssetId = asset.id;
    }
    if (files.audioEs?.[0]) {
      const asset = await this.storage.saveUploadedFile(
        files.audioEs[0],
        MediaKind.audio,
        userId,
      );
      data.audioEsAssetId = asset.id;
    }
    if (files.audioEmb?.[0]) {
      const asset = await this.storage.saveUploadedFile(
        files.audioEmb[0],
        MediaKind.audio,
        userId,
      );
      data.audioEmbAssetId = asset.id;
    }

    const item = await this.prisma.mediaContent.update({
      where: { id },
      data,
      include: contentInclude,
    });

    return { data: this.serialize(item) };
  }

  async removeContent(id: number) {
    const existing = await this.prisma.mediaContent.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) throw new NotFoundException('Contenido no encontrado');

    await this.prisma.mediaContent.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false },
    });
  }

  async reorderContents(categoryId: number | null, ids: number[]) {
    if (categoryId !== null) {
      await this.ensureMultimediaCategory(categoryId);
    }

    const items = await this.prisma.mediaContent.findMany({
      where: {
        categoryId,
        deletedAt: null,
        id: { in: ids },
      },
    });
    if (items.length !== ids.length) {
      throw new BadRequestException('IDs de contenido inválidos');
    }

    await this.prisma.$transaction(
      ids.map((contentId, index) =>
        this.prisma.mediaContent.update({
          where: { id: contentId },
          data: { sortOrder: index },
        }),
      ),
    );

    return this.listContents(categoryId ?? undefined, true);
  }

  private async ensureMultimediaCategory(categoryId: number) {
    const category = await this.prisma.category.findFirst({
      where: {
        id: categoryId,
        type: CategoryType.multimedia,
        deletedAt: null,
      },
    });
    if (!category) {
      throw new BadRequestException('Categoría multimedia no válida');
    }
    return category;
  }

  private serialize(item: {
    id: number;
    categoryId: number | null;
    title: string;
    textEs: string | null;
    textEmb: string | null;
    sortOrder: number;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
    image?: { publicUrl: string } | null;
    audioEs?: { publicUrl: string } | null;
    audioEmb?: { publicUrl: string } | null;
    category?: { id: number; name: string } | null;
  }) {
    return {
      id: item.id,
      categoryId: item.categoryId,
      categoryName: item.category?.name ?? null,
      title: item.title,
      textEs: item.textEs,
      textEmb: item.textEmb,
      sortOrder: item.sortOrder,
      isActive: item.isActive,
      imageUrl: item.image?.publicUrl ?? null,
      audioEsUrl: item.audioEs?.publicUrl ?? null,
      audioEmbUrl: item.audioEmb?.publicUrl ?? null,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    };
  }
}
