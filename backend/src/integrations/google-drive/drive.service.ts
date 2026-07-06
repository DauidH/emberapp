import {
  Injectable,
  ServiceUnavailableException,
  BadRequestException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { google, drive_v3 } from 'googleapis';
import { Readable } from 'stream';
import { readFile } from 'fs/promises';
import { existsSync } from 'fs';
import { resolve } from 'path';

export interface DriveFileMeta {
  id: string;
  name: string;
  mimeType: string;
  webViewLink?: string | null;
  webContentLink?: string | null;
  thumbnailLink?: string | null;
  size?: string | null;
}

@Injectable()
export class DriveService {
  private drive: drive_v3.Drive | null = null;
  private initialized = false;
  private serviceAccountEmail: string | null = null;

  constructor(private readonly config: ConfigService) {}

  async getStatus() {
    await this.ensureClient();
    return {
      data: {
        configured: this.initialized,
        serviceAccountEmail: this.serviceAccountEmail,
      },
    };
  }

  extractFolderId(input: string): string {
    const trimmed = input.trim();
    if (!trimmed.includes('/')) return trimmed;
    const match = trimmed.match(/[-\w]{25,}/);
    if (!match) {
      throw new BadRequestException('ID o URL de carpeta de Drive inválida');
    }
    return match[0];
  }

  async validateFolder(folderId: string): Promise<{ id: string; name: string }> {
    const client = await this.ensureClient();
    const id = this.extractFolderId(folderId);
    try {
      const res = await client.files.get({
        fileId: id,
        fields: 'id,name,mimeType',
        supportsAllDrives: true,
      });
      if (res.data.mimeType !== 'application/vnd.google-apps.folder') {
        throw new BadRequestException('El ID no corresponde a una carpeta');
      }
      return { id: res.data.id!, name: res.data.name! };
    } catch (err) {
      this.handleDriveError(err, 'No se pudo acceder a la carpeta de Drive');
    }
  }

  async listFiles(folderId: string): Promise<DriveFileMeta[]> {
    const client = await this.ensureClient();
    const id = this.extractFolderId(folderId);
    const files: DriveFileMeta[] = [];
    let pageToken: string | undefined;

    try {
      do {
        const res = await client.files.list({
          q: `'${id}' in parents and trashed=false`,
          fields:
            'nextPageToken, files(id,name,mimeType,webViewLink,webContentLink,thumbnailLink,size)',
          pageSize: 100,
          pageToken,
          supportsAllDrives: true,
          includeItemsFromAllDrives: true,
        });
        for (const f of res.data.files ?? []) {
          if (f.mimeType === 'application/vnd.google-apps.folder') continue;
          files.push({
            id: f.id!,
            name: f.name!,
            mimeType: f.mimeType!,
            webViewLink: f.webViewLink,
            webContentLink: f.webContentLink,
            thumbnailLink: f.thumbnailLink,
            size: f.size,
          });
        }
        pageToken = res.data.nextPageToken ?? undefined;
      } while (pageToken);
      return files;
    } catch (err) {
      this.handleDriveError(err, 'Error al listar archivos de Drive');
    }
  }

  async uploadFile(
    folderId: string,
    fileName: string,
    mimeType: string,
    buffer: Buffer,
  ): Promise<DriveFileMeta> {
    const client = await this.ensureClient();
    const parentId = this.extractFolderId(folderId);

    try {
      const res = await client.files.create({
        requestBody: {
          name: fileName,
          parents: [parentId],
        },
        media: { mimeType, body: Readable.from(buffer) },
        fields: 'id,name,mimeType,webViewLink,webContentLink,size',
        supportsAllDrives: true,
      });

      return {
        id: res.data.id!,
        name: res.data.name!,
        mimeType: res.data.mimeType!,
        webViewLink: res.data.webViewLink,
        webContentLink: res.data.webContentLink,
        size: res.data.size,
      };
    } catch (err) {
      this.handleDriveError(err, 'Error al subir archivo a Drive');
    }
  }

  private async ensureClient(): Promise<drive_v3.Drive> {
    if (this.drive) return this.drive;

    const keyPath = this.config.get<string>('GOOGLE_SERVICE_ACCOUNT_KEY_PATH');
    if (!keyPath || !existsSync(resolve(keyPath))) {
      throw new ServiceUnavailableException(
        'Google Drive no está configurado. Coloca la clave de Service Account en GOOGLE_SERVICE_ACCOUNT_KEY_PATH.',
      );
    }

    const raw = await readFile(resolve(keyPath), 'utf-8');
    const credentials = JSON.parse(raw) as {
      client_email: string;
      private_key: string;
    };
    this.serviceAccountEmail = credentials.client_email;

    const auth = new google.auth.GoogleAuth({
      credentials,
      scopes: ['https://www.googleapis.com/auth/drive'],
    });

    this.drive = google.drive({ version: 'v3', auth });
    this.initialized = true;
    return this.drive;
  }

  private handleDriveError(err: unknown, message: string): never {
    if (err instanceof BadRequestException) throw err;
    const detail =
      err instanceof Error ? err.message : 'Error desconocido de Drive';
    throw new ServiceUnavailableException(`${message}: ${detail}`);
  }
}
