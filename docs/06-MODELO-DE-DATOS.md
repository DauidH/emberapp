# 06 · Modelo de datos (ERD, tablas y relaciones)

Base de datos: **MariaDB**. Motor **InnoDB** (claves foráneas + transacciones).
Codificación **utf8mb4** (soporta todos los caracteres del Emberá y emojis).

> Convención: nombres de tablas en `snake_case` y plural; PK `id BIGINT
> UNSIGNED AUTO_INCREMENT`; timestamps `created_at`/`updated_at`; borrado lógico
> con `deleted_at` donde aplique; banderas `is_active` y orden `sort_order` en
> contenido administrable (ADR-007).

---

## 1. Diagrama entidad-relación (visión global)

```mermaid
erDiagram
    roles ||--o{ users : "tiene"
    roles ||--o{ role_permissions : ""
    permissions ||--o{ role_permissions : ""

    users ||--o{ classes : "imparte (docente)"
    classes ||--o{ class_students : ""
    users ||--o{ class_students : "es estudiante"

    categories ||--o{ guides : "agrupa"
    categories ||--o{ words : "agrupa"
    categories ||--o{ media_contents : "agrupa"

    guides ||--o{ submissions : "recibe"
    users ||--o{ submissions : "entrega (estudiante)"
    submissions ||--o| grades : "tiene"
    users ||--o{ grades : "califica (docente)"
    submissions ||--o{ submission_comments : "tiene"
    users ||--o{ submission_comments : "escribe"

    media_assets ||--o{ words : "imagen/audios"
    media_assets ||--o{ media_contents : "imagen/audios"
    media_assets ||--o{ info_items : "pdf"

    games ||--o{ game_scores : "registra"
    users ||--o{ game_scores : "juega"

    users ||--o{ audit_logs : "genera"
    users ||--o{ refresh_tokens : "posee"
    settings }o--|| users : "modificada por"
```

---

## 2. Catálogo de tablas

### 2.1 Identidad y acceso

#### `roles`
| Columna | Tipo | Notas |
|---------|------|-------|
| id | BIGINT UNSIGNED PK | |
| name | VARCHAR(50) UNIQUE | `superadmin`, `admin`, `teacher`, `student` |
| description | VARCHAR(255) | |
| created_at / updated_at | TIMESTAMP | |

> Roles fijos al inicio, pero en tabla (no hardcode) para poder añadir más.

#### `permissions` *(opcional, para RBAC granular y escalable)*
| Columna | Tipo | Notas |
|---------|------|-------|
| id | BIGINT UNSIGNED PK | |
| code | VARCHAR(100) UNIQUE | ej. `guides.create`, `users.delete` |
| description | VARCHAR(255) | |

#### `role_permissions` *(M:N roles↔permisos)*
| Columna | Tipo | Notas |
|---------|------|-------|
| role_id | FK → roles.id | |
| permission_id | FK → permissions.id | |
| PK (role_id, permission_id) | | |

> Si al inicio preferimos simplicidad, los permisos se derivan del rol en código.
> Estas dos tablas habilitan permisos finos sin migrar el modelo después.

#### `users`
| Columna | Tipo | Notas |
|---------|------|-------|
| id | BIGINT UNSIGNED PK | |
| google_id | VARCHAR(64) UNIQUE NULL | sub de Google OAuth |
| email | VARCHAR(255) UNIQUE | |
| name | VARCHAR(150) | |
| avatar_url | VARCHAR(500) NULL | |
| role_id | FK → roles.id | |
| password_hash | VARCHAR(255) NULL | solo acceso de emergencia admin (ver doc 08) |
| is_active | BOOLEAN default 1 | |
| last_login_at | TIMESTAMP NULL | |
| created_at / updated_at | TIMESTAMP | |
| deleted_at | TIMESTAMP NULL | borrado lógico |

#### `refresh_tokens`
| Columna | Tipo | Notas |
|---------|------|-------|
| id | BIGINT UNSIGNED PK | |
| user_id | FK → users.id | |
| token_hash | VARCHAR(255) | se guarda **hash**, nunca el token |
| expires_at | TIMESTAMP | |
| revoked_at | TIMESTAMP NULL | |
| created_at | TIMESTAMP | |

### 2.2 Clases (docente ↔ estudiantes)

#### `classes`
| Columna | Tipo | Notas |
|---------|------|-------|
| id | BIGINT UNSIGNED PK | |
| teacher_id | FK → users.id | dueño de la clase |
| name | VARCHAR(150) | |
| description | VARCHAR(500) NULL | |
| is_active | BOOLEAN default 1 | |
| created_at / updated_at | TIMESTAMP | |

#### `class_students` *(M:N clase↔estudiante)*
| Columna | Tipo | Notas |
|---------|------|-------|
| id | BIGINT UNSIGNED PK | |
| class_id | FK → classes.id | |
| student_id | FK → users.id | |
| assigned_at | TIMESTAMP | |
| UNIQUE (class_id, student_id) | | evita duplicados |

### 2.3 Categorías (transversal a 3 módulos)

#### `categories`
| Columna | Tipo | Notas |
|---------|------|-------|
| id | BIGINT UNSIGNED PK | |
| type | ENUM('guide','dictionary','multimedia') | discrimina el módulo |
| name | VARCHAR(150) | |
| description | VARCHAR(500) NULL | |
| icon_asset_id | FK → media_assets.id NULL | ícono opcional |
| drive_folder_id | VARCHAR(128) NULL | **solo type=guide**: carpeta A (guías) |
| drive_submissions_folder_id | VARCHAR(128) NULL | **solo type=guide**: carpeta B (respuestas) |
| sort_order | INT default 0 | ordenamiento |
| is_active | BOOLEAN default 1 | activar/desactivar |
| created_at / updated_at | TIMESTAMP | |
| deleted_at | TIMESTAMP NULL | |

> Una sola tabla de categorías con `type` evita duplicar lógica de CRUD/orden/
> activación. Las columnas de Drive solo se usan cuando `type='guide'`.

### 2.4 Módulo 1 — Guías

#### `guides`
| Columna | Tipo | Notas |
|---------|------|-------|
| id | BIGINT UNSIGNED PK | |
| category_id | FK → categories.id | |
| title | VARCHAR(255) | |
| description | TEXT NULL | |
| drive_file_id | VARCHAR(128) | id del archivo en Drive (estable) |
| file_name | VARCHAR(255) | |
| mime_type | VARCHAR(100) | pdf u otros |
| web_view_link | VARCHAR(500) NULL | ver en Drive |
| download_link | VARCHAR(500) NULL | descargar |
| thumbnail_link | VARCHAR(500) NULL | |
| size_bytes | BIGINT NULL | |
| sort_order | INT default 0 | |
| is_active | BOOLEAN default 1 | |
| synced_at | TIMESTAMP NULL | última sincronización con Drive |
| created_at / updated_at | TIMESTAMP | |
| UNIQUE (category_id, drive_file_id) | | |

> Las guías se **sincronizan** desde la carpeta de Drive (ver doc 09). Guardamos
> una fila por archivo para tener un ID estable al que asociar entregas y notas.

#### `submissions` *(entrega del estudiante)*
| Columna | Tipo | Notas |
|---------|------|-------|
| id | BIGINT UNSIGNED PK | |
| guide_id | FK → guides.id | |
| student_id | FK → users.id | |
| attempt_number | INT default 1 | permite reenvíos |
| drive_file_id | VARCHAR(128) NULL | archivo subido en carpeta B |
| file_name | VARCHAR(255) NULL | |
| mime_type | VARCHAR(100) NULL | |
| web_view_link | VARCHAR(500) NULL | |
| status | ENUM('submitted','graded','returned') default 'submitted' | |
| submitted_at | TIMESTAMP | |
| created_at / updated_at | TIMESTAMP | |
| UNIQUE (guide_id, student_id, attempt_number) | | |

#### `grades` *(1:1 con submission)*
| Columna | Tipo | Notas |
|---------|------|-------|
| id | BIGINT UNSIGNED PK | |
| submission_id | FK → submissions.id UNIQUE | |
| teacher_id | FK → users.id | quién calificó |
| score | DECIMAL(5,2) | nota obtenida |
| max_score | DECIMAL(5,2) default 100 | nota máxima |
| graded_at | TIMESTAMP | |
| created_at / updated_at | TIMESTAMP | |

#### `submission_comments` *(conversación por entrega)*
| Columna | Tipo | Notas |
|---------|------|-------|
| id | BIGINT UNSIGNED PK | |
| submission_id | FK → submissions.id | |
| author_id | FK → users.id | docente o estudiante |
| body | TEXT | |
| created_at | TIMESTAMP | |

### 2.5 Archivos en servidor

#### `media_assets`
| Columna | Tipo | Notas |
|---------|------|-------|
| id | BIGINT UNSIGNED PK | |
| kind | ENUM('image','audio','pdf','other') | |
| storage_path | VARCHAR(500) | ruta interna en el volumen `/uploads` |
| public_url | VARCHAR(500) | URL servida al cliente |
| original_name | VARCHAR(255) | |
| mime_type | VARCHAR(100) | |
| size_bytes | BIGINT | |
| created_by | FK → users.id NULL | |
| created_at | TIMESTAMP | |

> Centraliza todos los binarios del servidor. Otras tablas referencian por FK,
> evitando duplicar metadatos y permitiendo reutilizar un mismo asset.

### 2.6 Módulo 2 — Diccionario

#### `words`
| Columna | Tipo | Notas |
|---------|------|-------|
| id | BIGINT UNSIGNED PK | |
| category_id | FK → categories.id | type='dictionary' |
| text_es | VARCHAR(255) | español |
| text_emb | VARCHAR(255) | emberá |
| image_asset_id | FK → media_assets.id NULL | |
| audio_es_asset_id | FK → media_assets.id NULL | |
| audio_emb_asset_id | FK → media_assets.id NULL | |
| sort_order | INT default 0 | |
| is_active | BOOLEAN default 1 | |
| created_at / updated_at | TIMESTAMP | |
| deleted_at | TIMESTAMP NULL | |

> "Mover palabra entre categorías" = actualizar `category_id`.

### 2.7 Módulo 3A — Multimedia (material educativo)

#### `media_contents`
| Columna | Tipo | Notas |
|---------|------|-------|
| id | BIGINT UNSIGNED PK | |
| category_id | FK → categories.id NULL | type='multimedia' (opcional) |
| title | VARCHAR(255) | |
| text_es | TEXT NULL | |
| text_emb | TEXT NULL | |
| image_asset_id | FK → media_assets.id NULL | portada/imagen |
| audio_es_asset_id | FK → media_assets.id NULL | |
| audio_emb_asset_id | FK → media_assets.id NULL | |
| sort_order | INT default 0 | |
| is_active | BOOLEAN default 1 | |
| created_at / updated_at | TIMESTAMP | |
| deleted_at | TIMESTAMP NULL | |

### 2.8 Módulo 3B — Juegos

#### `games`
| Columna | Tipo | Notas |
|---------|------|-------|
| id | BIGINT UNSIGNED PK | |
| code | VARCHAR(64) UNIQUE | `word-meaning`, `sound-meaning`, `puzzle`... |
| name | VARCHAR(150) | |
| description | TEXT NULL | |
| config | JSON NULL | parámetros flexibles por juego |
| is_active | BOOLEAN default 1 | |
| sort_order | INT default 0 | |
| created_at / updated_at | TIMESTAMP | |

> `config` (JSON) permite definir cada juego sin cambiar el esquema. La lógica
> concreta se diseñará luego; el modelo ya es extensible (ver doc 11 §Juegos).

#### `game_scores`
| Columna | Tipo | Notas |
|---------|------|-------|
| id | BIGINT UNSIGNED PK | |
| game_id | FK → games.id | |
| student_id | FK → users.id | |
| score | INT | puntaje |
| details | JSON NULL | datos de la sesión (aciertos, tiempo...) |
| played_at | TIMESTAMP | |
| created_at | TIMESTAMP | |

### 2.9 Módulo 4 — Información

#### `info_items`
| Columna | Tipo | Notas |
|---------|------|-------|
| id | BIGINT UNSIGNED PK | |
| type | ENUM('manual_es','manual_emb','rights','credits') | |
| title | VARCHAR(255) | |
| body | TEXT NULL | texto (derechos/créditos) |
| pdf_asset_id | FK → media_assets.id NULL | PDF (manuales) |
| sort_order | INT default 0 | |
| is_active | BOOLEAN default 1 | |
| created_at / updated_at | TIMESTAMP | |

### 2.10 Configuración y auditoría

#### `settings` *(configuración global dinámica clave-valor)*
| Columna | Tipo | Notas |
|---------|------|-------|
| id | BIGINT UNSIGNED PK | |
| `key` | VARCHAR(100) UNIQUE | ej. `app.name`, `drive.default_guides_folder` |
| value | TEXT NULL | puede ser JSON |
| description | VARCHAR(255) NULL | |
| updated_by | FK → users.id NULL | |
| updated_at | TIMESTAMP | |

#### `audit_logs`
| Columna | Tipo | Notas |
|---------|------|-------|
| id | BIGINT UNSIGNED PK | |
| user_id | FK → users.id NULL | autor de la acción |
| action | VARCHAR(100) | ej. `category.created` |
| entity_type | VARCHAR(100) NULL | |
| entity_id | BIGINT NULL | |
| metadata | JSON NULL | antes/después, contexto |
| ip_address | VARCHAR(45) NULL | |
| created_at | TIMESTAMP | |

---

## 3. Relaciones clave (resumen en lenguaje natural)

- Un **rol** tiene muchos **usuarios**; un usuario tiene un rol.
- Un **docente** (user) imparte muchas **clases**; una clase tiene muchos
  **estudiantes** (M:N vía `class_students`).
- Una **categoría** (según su `type`) agrupa muchas **guías**, **palabras** o
  **contenidos multimedia**.
- Una **guía** recibe muchas **entregas** (`submissions`); cada entrega es de un
  **estudiante**.
- Una **entrega** tiene **una calificación** (`grades`, 1:1) y muchos
  **comentarios** (`submission_comments`).
- **Palabras** y **contenidos multimedia** referencian **media_assets** para
  imagen y audios (servidor).
- Un **juego** registra muchos **puntajes** (`game_scores`) por estudiante.
- **info_items** referencia **media_assets** para los PDFs de manuales.
- **audit_logs** y **settings** registran quién hizo/cambió qué.

---

## 4. Índices recomendados

- `users(email)`, `users(google_id)` — login.
- `guides(category_id, is_active, sort_order)` — listados.
- `words(category_id, is_active, sort_order)` — listados del diccionario.
- `submissions(student_id)`, `submissions(guide_id)` — consultas de entregas.
- `game_scores(student_id, game_id)`, `game_scores(game_id, score)` — rankings.
- `audit_logs(user_id, created_at)`, `audit_logs(entity_type, entity_id)`.

---

## 5. Integridad y borrado

- **FKs con `ON DELETE`** pensado por caso:
  - `class_students` → `ON DELETE CASCADE` (si se borra la clase).
  - `submissions`/`grades`/`comments` → **no** borrar en cascada al desactivar
    una guía: las guías usan `is_active` (borrado lógico) para no perder historial
    académico.
  - `media_assets` referenciados → `ON DELETE SET NULL` para no romper filas.
- **Borrado lógico** (`deleted_at`) en `users`, `categories`, `words`,
  `media_contents`: preserva trazabilidad.
- **Transacciones** en operaciones compuestas (ej. crear palabra + subir 3
  archivos): si algo falla, se revierte todo.

---

## 6. Datos semilla (seed inicial)

Al desplegar por primera vez se insertan, **vía seed** (no hardcode en código de
aplicación):
- Los 4 roles base.
- El **Superadministrador** (oculto), configurado por variable de entorno.
- Settings por defecto (nombre de app, etc.).

> Ver [`08-AUTENTICACION-Y-ROLES.md`](08-AUTENTICACION-Y-ROLES.md) §Superadmin.
