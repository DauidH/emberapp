import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { CategoryType, MediaKind } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { StorageService } from '../../integrations/storage/storage.service';
import { CategoriesService } from '../categories/categories.service';
import { CreateWordDto, UpdateWordDto } from './dto/word.dto';

const wordInclude = {
  image: true,
  audioEs: true,
  audioEmb: true,
  category: true,
} as const;

@Injectable()
export class DictionaryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly categories: CategoriesService,
  ) {}

  async listCategories() {
    return this.categories.findAll(CategoryType.dictionary);
  }

  async listWords(categoryId: number, includeInactive = false) {
    await this.ensureDictionaryCategory(categoryId);

    const words = await this.prisma.word.findMany({
      where: {
        categoryId,
        deletedAt: null,
        ...(!includeInactive ? { isActive: true } : {}),
      },
      orderBy: [{ sortOrder: 'asc' }, { textEs: 'asc' }],
      include: wordInclude,
    });

    return { data: words.map((w) => this.serializeWord(w)) };
  }

  async findWord(id: number) {
    const word = await this.prisma.word.findFirst({
      where: { id, deletedAt: null },
      include: wordInclude,
    });
    if (!word) throw new NotFoundException('Palabra no encontrada');
    return { data: this.serializeWord(word) };
  }

  async createWord(
    dto: CreateWordDto,
    files: {
      image?: Express.Multer.File[];
      audioEs?: Express.Multer.File[];
      audioEmb?: Express.Multer.File[];
    },
    userId: number,
  ) {
    await this.ensureDictionaryCategory(dto.categoryId);

    const maxOrder = await this.prisma.word.aggregate({
      where: { categoryId: dto.categoryId, deletedAt: null },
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

    const word = await this.prisma.word.create({
      data: {
        categoryId: dto.categoryId,
        textEs: dto.textEs,
        textEmb: dto.textEmb,
        sortOrder: dto.sortOrder ?? (maxOrder._max.sortOrder ?? 0) + 1,
        imageAssetId,
        audioEsAssetId,
        audioEmbAssetId,
      },
      include: wordInclude,
    });

    return { data: this.serializeWord(word) };
  }

  async updateWord(
    id: number,
    dto: UpdateWordDto,
    files: {
      image?: Express.Multer.File[];
      audioEs?: Express.Multer.File[];
      audioEmb?: Express.Multer.File[];
    },
    userId: number,
  ) {
    const existing = await this.prisma.word.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) throw new NotFoundException('Palabra no encontrada');

    if (dto.categoryId) {
      await this.ensureDictionaryCategory(dto.categoryId);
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

    const word = await this.prisma.word.update({
      where: { id },
      data,
      include: wordInclude,
    });

    return { data: this.serializeWord(word) };
  }

  async removeWord(id: number) {
    const existing = await this.prisma.word.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) throw new NotFoundException('Palabra no encontrada');

    await this.prisma.word.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false },
    });
  }

  async reorderWords(categoryId: number, ids: number[]) {
    await this.ensureDictionaryCategory(categoryId);

    const words = await this.prisma.word.findMany({
      where: { categoryId, deletedAt: null, id: { in: ids } },
    });
    if (words.length !== ids.length) {
      throw new BadRequestException('IDs de palabra inválidos');
    }

    await this.prisma.$transaction(
      ids.map((wordId, index) =>
        this.prisma.word.update({
          where: { id: wordId },
          data: { sortOrder: index },
        }),
      ),
    );

    return this.listWords(categoryId, true);
  }

  private async ensureDictionaryCategory(categoryId: number) {
    const category = await this.prisma.category.findFirst({
      where: {
        id: categoryId,
        type: CategoryType.dictionary,
        deletedAt: null,
      },
    });
    if (!category) {
      throw new BadRequestException('Categoría de diccionario no válida');
    }
    return category;
  }

  private serializeWord(word: {
    id: number;
    categoryId: number;
    textEs: string;
    textEmb: string;
    sortOrder: number;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
    image?: { publicUrl: string } | null;
    audioEs?: { publicUrl: string } | null;
    audioEmb?: { publicUrl: string } | null;
    category?: { id: number; name: string };
  }) {
    return {
      id: word.id,
      categoryId: word.categoryId,
      categoryName: word.category?.name,
      textEs: word.textEs,
      textEmb: word.textEmb,
      sortOrder: word.sortOrder,
      isActive: word.isActive,
      imageUrl: word.image?.publicUrl ?? null,
      audioEsUrl: word.audioEs?.publicUrl ?? null,
      audioEmbUrl: word.audioEmb?.publicUrl ?? null,
      createdAt: word.createdAt,
      updatedAt: word.updatedAt,
    };
  }
}
