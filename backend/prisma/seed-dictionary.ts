/**
 * Seed del diccionario a partir del contenido importado de la APK.
 * Fuente de datos: prisma/seed-data/dictionary.json (autocontenida).
 * Los archivos de audio/imagen ya viven en backend/uploads/dictionary.
 *
 * Idempotente: si una categoría ya tiene palabras, se omite.
 *
 *   npm run prisma:seed:dictionary
 */
import 'dotenv/config';
import { PrismaClient, CategoryType, MediaKind } from '@prisma/client';
import { readFileSync, statSync } from 'fs';
import { join, resolve, extname } from 'path';

const prisma = new PrismaClient();

const BACKEND = resolve(__dirname, '..');
const UPLOADS = join(BACKEND, 'uploads');
const DATA_FILE = join(__dirname, 'seed-data', 'dictionary.json');
const BACKEND_URL = process.env.BACKEND_URL ?? 'http://localhost:3000';

type SeedCategory = {
  key: string;
  name: string;
  nameEmb: string | null;
  description: string | null;
  sortOrder: number;
};
type SeedWord = {
  categoryKey: string;
  textEs: string;
  textEmb: string;
  audioEs: string | null;
  audioEmb: string | null;
  image: string | null;
  sortOrder: number;
};
type SeedData = { categories: SeedCategory[]; words: SeedWord[] };

function mimeFor(storagePath: string): string {
  const ext = extname(storagePath).toLowerCase();
  const map: Record<string, string> = {
    '.mp3': 'audio/mpeg',
    '.wav': 'audio/wav',
    '.ogg': 'audio/ogg',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
  };
  return map[ext] ?? 'application/octet-stream';
}

const assetCache = new Map<string, number>();

async function getOrCreateAsset(
  storagePath: string | null,
  kind: MediaKind,
): Promise<number | null> {
  if (!storagePath) return null;
  if (assetCache.has(storagePath)) return assetCache.get(storagePath)!;

  const existing = await prisma.mediaAsset.findFirst({ where: { storagePath } });
  if (existing) {
    assetCache.set(storagePath, existing.id);
    return existing.id;
  }

  const absolute = join(UPLOADS, storagePath);
  let sizeBytes = 0;
  try {
    sizeBytes = statSync(absolute).size;
  } catch {
    return null; // el archivo físico no existe; omitimos el asset
  }

  const asset = await prisma.mediaAsset.create({
    data: {
      kind,
      storagePath,
      publicUrl: `${BACKEND_URL}/uploads/${storagePath}`,
      originalName: storagePath.split('/').pop() ?? storagePath,
      mimeType: mimeFor(storagePath),
      sizeBytes: BigInt(sizeBytes),
    },
  });
  assetCache.set(storagePath, asset.id);
  return asset.id;
}

/**
 * Borra por completo los datos previos del diccionario (palabras, categorías de
 * tipo dictionary y los media assets que viven bajo uploads/dictionary), para
 * reconstruir la estructura desde cero de forma limpia.
 */
async function resetDictionary() {
  const dictCategories = await prisma.category.findMany({
    where: { type: CategoryType.dictionary },
    select: { id: true },
  });
  const ids = dictCategories.map((c) => c.id);
  if (ids.length > 0) {
    await prisma.word.deleteMany({ where: { categoryId: { in: ids } } });
    await prisma.category.deleteMany({ where: { id: { in: ids } } });
  }
  // Media assets importados del diccionario (no referenciados ya por ninguna palabra)
  await prisma.mediaAsset.deleteMany({
    where: { storagePath: { startsWith: 'dictionary/' } },
  });
}

async function main() {
  const data: SeedData = JSON.parse(readFileSync(DATA_FILE, 'utf8'));

  await resetDictionary();

  // 1. Categorías
  const catIdByKey = new Map<string, number>();
  for (const c of data.categories) {
    const cat = await prisma.category.create({
      data: {
        type: CategoryType.dictionary,
        name: c.name,
        nameEmb: c.nameEmb,
        description: c.description,
        sortOrder: c.sortOrder,
      },
    });
    catIdByKey.set(c.key, cat.id);
  }

  // 2. Palabras
  let created = 0;
  for (const w of data.words) {
    const categoryId = catIdByKey.get(w.categoryKey);
    if (!categoryId) continue;

    const imageAssetId = await getOrCreateAsset(w.image, MediaKind.image);
    const audioEsAssetId = await getOrCreateAsset(w.audioEs, MediaKind.audio);
    const audioEmbAssetId = await getOrCreateAsset(w.audioEmb, MediaKind.audio);

    await prisma.word.create({
      data: {
        categoryId,
        textEs: w.textEs,
        textEmb: w.textEmb,
        sortOrder: w.sortOrder,
        imageAssetId: imageAssetId ?? undefined,
        audioEsAssetId: audioEsAssetId ?? undefined,
        audioEmbAssetId: audioEmbAssetId ?? undefined,
      },
    });
    created++;
  }

  console.log(`Categorías: ${data.categories.length}, palabras creadas: ${created}`);
  console.log('Seed de diccionario completado.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
