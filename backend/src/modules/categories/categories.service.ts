import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { CategoryType, Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { CreateCategoryDto, UpdateCategoryDto } from './dto/category.dto';

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(type?: CategoryType, includeInactive = false) {
    const where: Prisma.CategoryWhereInput = {
      deletedAt: null,
      ...(type ? { type } : {}),
      ...(!includeInactive ? { isActive: true } : {}),
    };

    const items = await this.prisma.category.findMany({
      where,
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: { iconAsset: true },
    });

    return { data: items.map((c) => this.serialize(c)) };
  }

  async findOne(id: number) {
    const category = await this.prisma.category.findFirst({
      where: { id, deletedAt: null },
      include: { iconAsset: true },
    });
    if (!category) throw new NotFoundException('Categoría no encontrada');
    return { data: this.serialize(category) };
  }

  async create(dto: CreateCategoryDto) {
    const maxOrder = await this.prisma.category.aggregate({
      where: { type: dto.type, deletedAt: null },
      _max: { sortOrder: true },
    });

    const category = await this.prisma.category.create({
      data: {
        type: dto.type,
        name: dto.name,
        nameEmb: dto.nameEmb,
        description: dto.description,
        sortOrder: dto.sortOrder ?? (maxOrder._max.sortOrder ?? 0) + 1,
      },
      include: { iconAsset: true },
    });

    return { data: this.serialize(category) };
  }

  async update(id: number, dto: UpdateCategoryDto) {
    await this.ensureExists(id);
    const category = await this.prisma.category.update({
      where: { id },
      data: dto,
      include: { iconAsset: true },
    });
    return { data: this.serialize(category) };
  }

  async remove(id: number) {
    await this.ensureExists(id);
    await this.prisma.category.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false },
    });
  }

  async toggle(id: number) {
    const cat = await this.ensureExists(id);
    const updated = await this.prisma.category.update({
      where: { id },
      data: { isActive: !cat.isActive },
      include: { iconAsset: true },
    });
    return { data: this.serialize(updated) };
  }

  async reorder(type: CategoryType, ids: number[]) {
    const categories = await this.prisma.category.findMany({
      where: { type, deletedAt: null, id: { in: ids } },
    });
    if (categories.length !== ids.length) {
      throw new BadRequestException('IDs de categoría inválidos');
    }

    await this.prisma.$transaction(
      ids.map((id, index) =>
        this.prisma.category.update({
          where: { id },
          data: { sortOrder: index },
        }),
      ),
    );

    return this.findAll(type, true);
  }

  async ensureExists(id: number) {
    const category = await this.prisma.category.findFirst({
      where: { id, deletedAt: null },
    });
    if (!category) throw new NotFoundException('Categoría no encontrada');
    return category;
  }

  private serialize(category: {
    id: number;
    type: CategoryType;
    name: string;
    nameEmb?: string | null;
    description: string | null;
    sortOrder: number;
    isActive: boolean;
    driveFolderId?: string | null;
    driveSubmissionsFolderId?: string | null;
    createdAt: Date;
    updatedAt: Date;
    iconAsset?: { publicUrl: string } | null;
  }) {
    return {
      id: category.id,
      type: category.type,
      name: category.name,
      nameEmb: category.nameEmb ?? null,
      description: category.description,
      sortOrder: category.sortOrder,
      isActive: category.isActive,
      iconUrl: category.iconAsset?.publicUrl ?? null,
      driveFolderId: category.driveFolderId ?? null,
      driveSubmissionsFolderId: category.driveSubmissionsFolderId ?? null,
      createdAt: category.createdAt,
      updatedAt: category.updatedAt,
    };
  }
}
