import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MediaKind } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { mkdir, writeFile, unlink } from 'fs/promises';
import { join, extname } from 'path';
import { randomUUID } from 'crypto';

const IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const AUDIO_MIMES = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/ogg',
  'audio/webm',
  'audio/x-wav',
]);

@Injectable()
export class StorageService {
  private readonly uploadsDir: string;
  private readonly backendUrl: string;
  private readonly maxBytes: number;

  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    this.uploadsDir = this.config.get<string>('UPLOADS_DIR', './uploads');
    this.backendUrl = this.config.getOrThrow<string>('BACKEND_URL');
    const maxMb = this.config.get<number>('MAX_UPLOAD_SIZE_MB', 25);
    this.maxBytes = maxMb * 1024 * 1024;
  }

  async saveUploadedFile(
    file: Express.Multer.File,
    kind: MediaKind,
    createdById?: number,
  ) {
    if (!file) {
      throw new BadRequestException('Archivo requerido');
    }
    if (file.size > this.maxBytes) {
      throw new BadRequestException('Archivo demasiado grande');
    }

    this.validateMime(file.mimetype, kind);

    const subdir = kind === 'audio' ? 'audio' : kind === 'image' ? 'images' : 'files';
    const dir = join(this.uploadsDir, subdir);
    await mkdir(dir, { recursive: true });

    const ext = extname(file.originalname) || this.extFromMime(file.mimetype);
    const filename = `${randomUUID()}${ext}`;
    const storagePath = join(subdir, filename);
    const absolutePath = join(this.uploadsDir, storagePath);

    await writeFile(absolutePath, file.buffer);

    const publicUrl = `${this.backendUrl}/uploads/${storagePath.replace(/\\/g, '/')}`;

    const asset = await this.prisma.mediaAsset.create({
      data: {
        kind,
        storagePath: storagePath.replace(/\\/g, '/'),
        publicUrl,
        originalName: file.originalname,
        mimeType: file.mimetype,
        sizeBytes: BigInt(file.size),
        createdById,
      },
    });

    return this.serializeAsset(asset);
  }

  async findAsset(id: number) {
    const asset = await this.prisma.mediaAsset.findUnique({ where: { id } });
    if (!asset) throw new NotFoundException('Archivo no encontrado');
    return { data: this.serializeAsset(asset) };
  }

  async deleteAsset(id: number) {
    const asset = await this.prisma.mediaAsset.findUnique({ where: { id } });
    if (!asset) throw new NotFoundException('Archivo no encontrado');

    const absolutePath = join(this.uploadsDir, asset.storagePath);
    try {
      await unlink(absolutePath);
    } catch {
      // El archivo físico puede no existir; seguimos con el borrado en BD.
    }

    await this.prisma.mediaAsset.delete({ where: { id } });
  }

  private validateMime(mime: string, kind: MediaKind) {
    if (kind === 'image' && !IMAGE_MIMES.has(mime)) {
      throw new BadRequestException(`Tipo de imagen no permitido: ${mime}`);
    }
    if (kind === 'audio' && !AUDIO_MIMES.has(mime)) {
      throw new BadRequestException(`Tipo de audio no permitido: ${mime}`);
    }
  }

  private extFromMime(mime: string): string {
    const map: Record<string, string> = {
      'image/jpeg': '.jpg',
      'image/png': '.png',
      'image/webp': '.webp',
      'image/gif': '.gif',
      'audio/mpeg': '.mp3',
      'audio/mp3': '.mp3',
      'audio/wav': '.wav',
      'audio/ogg': '.ogg',
      'audio/webm': '.webm',
    };
    return map[mime] ?? '';
  }

  serializeAsset(asset: {
    id: number;
    kind: MediaKind;
    storagePath: string;
    publicUrl: string;
    originalName: string;
    mimeType: string;
    sizeBytes: bigint;
    createdAt: Date;
  }) {
    return {
      id: asset.id,
      kind: asset.kind,
      storagePath: asset.storagePath,
      publicUrl: asset.publicUrl,
      originalName: asset.originalName,
      mimeType: asset.mimeType,
      sizeBytes: Number(asset.sizeBytes),
      createdAt: asset.createdAt,
    };
  }
}
