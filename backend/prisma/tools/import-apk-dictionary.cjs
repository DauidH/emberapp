/*
 * Importador (uso único) del contenido del diccionario de la APK EmberApp v2.0.1.
 *
 * Reproduce la MISMA estructura de categorías que la app original:
 *   - Alfabeto ẼBẼRÃ CHAMÍ  (todas las palabras del abecedario, en una sola categoría)
 *   - Animales
 *   - Miembros de la familia
 *   - Colores
 *   - Números
 *   - Elementos de la naturaleza
 *   - Objetos o cosas
 *
 * - Copia los audios e imágenes desde la APK descomprimida (legacy/) a
 *   backend/uploads/dictionary, de modo que el contenido quede DENTRO de la app.
 * - Genera backend/prisma/seed-data/dictionary.json (fuente autocontenida del seed).
 *
 *   node prisma/tools/import-apk-dictionary.cjs
 */
const fs = require('fs');
const path = require('path');

const BACKEND = path.resolve(__dirname, '..', '..'); // .../backend
const PROJECT = path.resolve(BACKEND, '..'); // .../emberapp
const LEGACY = path.join(PROJECT, 'legacy');
const APK = path.join(LEGACY, 'apk-extracted');
const EXTRACTED = path.join(LEGACY, 'dictionary-extracted.json');

const UPLOADS = path.join(BACKEND, 'uploads', 'dictionary');
const UP_AUDIO = path.join(UPLOADS, 'audio');
const UP_IMG = path.join(UPLOADS, 'images');
const SEED_DATA_DIR = path.join(BACKEND, 'prisma', 'seed-data');
const SEED_DATA_FILE = path.join(SEED_DATA_DIR, 'dictionary.json');

if (!fs.existsSync(EXTRACTED)) {
  console.error('No se encontró', EXTRACTED, '\nEjecuta antes la extracción.');
  process.exit(1);
}

[UP_AUDIO, UP_IMG, SEED_DATA_DIR].forEach((d) => fs.mkdirSync(d, { recursive: true }));

const extracted = JSON.parse(fs.readFileSync(EXTRACTED, 'utf8'));

// ---- Definición de categorías (igual que la app real) ----
const CATEGORIES = [
  {
    key: 'alfabeto',
    name: 'Alfabeto ẼBẼRÃ CHAMÍ',
    nameEmb: 'Ẽbẽrã beɗea',
    description: 'Abecedario emberá chamí con pronunciación en emberá y español.',
    sortOrder: 0,
  },
  { key: 'animales', name: 'Animales', nameEmb: null, description: null, sortOrder: 1 },
  { key: 'familia', name: 'Miembros de la familia', nameEmb: null, description: null, sortOrder: 2 },
  { key: 'colores', name: 'Colores', nameEmb: null, description: null, sortOrder: 3 },
  { key: 'numeros', name: 'Números', nameEmb: null, description: null, sortOrder: 4 },
  { key: 'naturaleza', name: 'Elementos de la naturaleza', nameEmb: null, description: null, sortOrder: 5 },
  { key: 'objetos', name: 'Objetos o cosas', nameEmb: null, description: null, sortOrder: 6 },
];

// Mapeo de cada palabra temática a su categoría real + etiqueta en español con acentos.
const THEMATIC = {
  animales: { cerdo: 'Cerdo', conejo: 'Conejo', gallina: 'Gallina', gato: 'Gato', perro: 'Perro' },
  familia: { papa: 'Papá', mama: 'Mamá', hermano: 'Hermano', hermana: 'Hermana', hijo: 'Hijo', hija: 'Hija' },
  colores: { amarillo: 'Amarillo', blanco: 'Blanco', negro: 'Negro', rojo: 'Rojo', verde: 'Verde' },
  numeros: { uno: 'Uno', dos: 'Dos', tres: 'Tres', cuatro: 'Cuatro', cinco: 'Cinco' },
  naturaleza: { agua: 'Agua', aire: 'Aire', fuego: 'Fuego', piedra: 'Piedra', sol: 'Sol', tierra: 'Tierra' },
  objetos: { casa: 'Casa', camino: 'Camino', silla: 'Silla', lena: 'Leña' },
};
// slug -> { catKey, label }
const slugToThematic = new Map();
for (const [catKey, words] of Object.entries(THEMATIC)) {
  for (const [slug, label] of Object.entries(words)) {
    slugToThematic.set(slug, { catKey, label });
  }
}

// Clave de orden alfabético: minúsculas y sin diacríticos, para que las palabras
// del alfabeto queden de la A hacia abajo (ã junto a a, ẽ junto a e, etc.).
function alphaKey(s) {
  return (s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // quita tildes/diacríticos combinables
    .replace(/[^a-z]/g, ''); // ignora guiones bajos, números, etc.
}

function copy(srcRel, destDir) {
  const src = path.join(APK, 'res', srcRel);
  if (!fs.existsSync(src)) return null;
  const file = path.basename(src);
  const dest = path.join(destDir, file);
  if (!fs.existsSync(dest)) fs.copyFileSync(src, dest);
  return file;
}

function capitalize(s) {
  if (!s) return s;
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// ---- Construcción de palabras ----
const words = [];
let copiedAudio = 0;
let copiedImg = 0;

// 1) Alfabeto: todas las entradas 'alfabeto' van a una sola categoría,
//    ordenadas alfabéticamente por el término en emberá (de la A hacia abajo).
const alfabeto = extracted.entries
  .filter((e) => e.categoria === 'alfabeto')
  .map((e) => {
    let textEs = '';
    let textEmb = e.slug;
    if (e.source === 'bundle' && e.embera && e.espanol) {
      textEs = capitalize(e.espanol);
      textEmb = e.embera;
    }
    return { e, textEs, textEmb };
  })
  .sort((a, b) => {
    const k = alphaKey(a.textEmb).localeCompare(alphaKey(b.textEmb), 'es');
    return k !== 0 ? k : a.textEmb.localeCompare(b.textEmb, 'es');
  });

let order = 0;
for (const { e, textEs, textEmb } of alfabeto) {
  const audioEs = e.audioEs ? `dictionary/audio/${copy(e.audioEs, UP_AUDIO)}` : null;
  const audioEmb = e.audioEm ? `dictionary/audio/${copy(e.audioEm, UP_AUDIO)}` : null;
  if (audioEs) copiedAudio++;
  if (audioEmb) copiedAudio++;
  words.push({
    categoryKey: 'alfabeto',
    textEs,
    textEmb,
    audioEs,
    audioEmb,
    image: null,
    sortOrder: order++,
  });
}

// 2) Temáticas: solo las palabras reales (se excluyen los slugs que eran nombres de categoría).
const orderByCat = {};
const dic = extracted.entries.filter((e) => e.categoria === 'diccionario');
for (const e of dic) {
  const mapped = slugToThematic.get(e.slug);
  if (!mapped) continue; // animales/colores/numeros/... (encabezados) → se omiten

  const audioEs = e.audioEs ? `dictionary/audio/${copy(e.audioEs, UP_AUDIO)}` : null;
  const audioEmb = e.audioEm ? `dictionary/audio/${copy(e.audioEm, UP_AUDIO)}` : null;
  if (audioEs) copiedAudio++;
  if (audioEmb) copiedAudio++;

  let image = null;
  if (e.imagen) {
    const f = copy(e.imagen, UP_IMG);
    if (f) {
      image = `dictionary/images/${f}`;
      copiedImg++;
    }
  }

  orderByCat[mapped.catKey] = (orderByCat[mapped.catKey] || 0) + 1;
  words.push({
    categoryKey: mapped.catKey,
    textEs: mapped.label,
    textEmb: '', // el texto emberá vivía en Firestore; editable desde el panel admin
    audioEs,
    audioEmb,
    image,
    sortOrder: orderByCat[mapped.catKey] - 1,
  });
}

const out = {
  generatedAt: new Date().toISOString(),
  source: 'EmberApp v2.0.1.apk',
  categories: CATEGORIES,
  words,
};
fs.writeFileSync(SEED_DATA_FILE, JSON.stringify(out, null, 2), 'utf8');

const byCat = {};
for (const w of words) byCat[w.categoryKey] = (byCat[w.categoryKey] || 0) + 1;
console.log('Audios copiados:', copiedAudio);
console.log('Imágenes copiadas:', copiedImg);
console.log('Categorías:', CATEGORIES.length);
console.log('Palabras por categoría:', JSON.stringify(byCat, null, 2));
console.log('Total palabras:', words.length);
console.log('seed-data escrito en:', path.relative(PROJECT, SEED_DATA_FILE));
