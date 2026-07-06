# CHANGELOG / Bitácora de decisiones

Historial cronológico de **todo** lo que ocurre en el proyecto: decisiones,
cambios de arquitectura, hitos de cada fase y motivos. Este es el "diario de a
bordo" que permite reconstruir el contexto en cualquier momento.

> Formato: cada entrada lleva **fecha**, **tipo** (Decisión / Cambio / Hito /
> Pendiente) y el **porqué**. Las decisiones de arquitectura se referencian con
> su ADR en [`03-STACK-Y-DECISIONES.md`](03-STACK-Y-DECISIONES.md).

---

## 2026-06-26

### Hito — Fase 0 iniciada: arquitectura y documentación
- Se creó la documentación completa de arquitectura (docs/00–15) para validación
  previa al desarrollo. **Motivo:** el cliente pidió validar toda la arquitectura
  antes de escribir código.
- Estado del repositorio: vacío (greenfield), sin git inicializado.

### Decisión — Estructura de documentación modular en `docs/`
- Se optó por múltiples archivos `.md` numerados + un índice maestro
  (`00-INDICE.md`) y esta bitácora. **Motivo:** mantenibilidad, navegación clara
  y posibilidad de que cualquiera (o la IA) recupere el contexto completo.

### Decisiones de arquitectura registradas (ver ADRs)
- **ADR-001:** Cliente-servidor desacoplado (React SPA + NestJS REST).
- **ADR-002:** MariaDB como base de datos relacional.
- **ADR-003:** Almacenamiento híbrido (servidor para imágenes/audios; Drive para
  guías/respuestas).
- **ADR-004:** Google OAuth para autenticación + JWT propio para sesión/roles.
- **ADR-005:** API versionada (`/api/v1`).
- **ADR-006:** Contenido 100% dinámico (sin hardcode).
- **ADR-007:** Soft delete + `is_active` + `sort_order` en contenido
  administrable.

### Decisión — Decisiones abiertas resueltas (validadas por el cliente)
- **D-1:** ✅ **TypeScript** en backend y frontend. *Motivo:* es el estándar de
  NestJS, reduce bugs y permite contratos compartidos.
- **D-2:** ✅ **Prisma** como ORM. *Motivo:* mejor DX, migraciones claras y
  type-safety.
- **D-3:** ✅ PDFs de "Información" en el **servidor propio**.
- **D-4:** ✅ **Service Account** para Google Drive. *Motivo:* simplicidad
  operativa para un backend.
- **D-5:** ✅ **Solo Google OAuth** + **acceso de emergencia** para
  admin/superadmin.

> Detalle en [`03-STACK-Y-DECISIONES.md`](03-STACK-Y-DECISIONES.md) §2.

### Hito — Fase 1 iniciada: cimientos (infra, auth, usuarios)
- Se comienza el scaffolding del monorepo (`backend/`, `frontend/`, `deploy/`).
- Entorno verificado: Node v20.11.1, npm 10.2.4, Git 2.44, Docker 29.5.2.

---

## Plantilla para futuras entradas

```
## AAAA-MM-DD

### <Tipo> — <Título breve>
- Qué cambió / se decidió.
- **Motivo:** por qué.
- Impacto / documentos actualizados.
```

---

## Índice de hitos por fase (se irá completando)

### Hito — Fase 1: código base (backend + frontend)
- **Backend:** NestJS con módulos `auth`, `users`, `health`, Prisma (roles,
  users, refresh_tokens, settings, audit_logs), guards JWT/roles, Swagger,
  validación de entorno, manejo uniforme de errores.
- **Frontend:** Vite + React + Tailwind, login Google + admin, callback OAuth,
  sesión JWT con refresh, rutas protegidas, layout y dashboard.
- **Infra local:** `deploy/docker-compose.yml` (MariaDB + Adminer).
- **Nota:** Prisma fijado en v6 por compatibilidad con Node 20.11.1 del entorno.

### Hito — Fase 2: Módulo Diccionario
- **Backend:** tablas `categories`, `media_assets`, `words`; `StorageService` con
  subida de imágenes/audios; módulos `categories`, `dictionary`, `media`;
  archivos estáticos en `/uploads/`.
- **Frontend:** vista de usuario (categorías + palabras + reproductor de audio);
  panel admin (`/admin/dictionary`) para CRUD de categorías y palabras.
- **Migración:** `20260627011245_dictionary_module`.

### Hito — Fase 3: Guías + Google Drive
- **Backend:** tablas `classes`, `class_students`, `guides`, `submissions`, `grades`,
  `submission_comments`; `DriveService` (googleapis); módulos `classes`, `guides`,
  `submissions`; endpoint `GET /users/students` para asignación.
- **Frontend:** vista estudiante (`/app/guides`); panel docente/admin (`/admin/guides`,
  `/admin/classes`, calificación de entregas).
- **Migración:** `20260627012926_guides_module`.

### Hito — Fase 4: Módulo Multimedia
- **Backend:** tabla `media_contents`; módulo `multimedia` (CRUD con imagen y audios
  vía `StorageService`).
- **Frontend:** vista usuario (`/app/multimedia`, lector bilingüe); panel admin
  (`/admin/multimedia`).
- **Migración:** `20260627020010_multimedia_module`.

### Hito — Fase 5: Juegos educativos
- **Backend:** tablas `games`, `game_scores`; módulo `games` (CRUD, puntajes,
  leaderboard).
- **Frontend:** `GameRegistry` + `GameContainer`; juego `word-meaning`; páginas
  `/app/games` y `/admin/games`.
- **Migración:** `20260627031119_games_module`.

| Fase | Estado | Fecha cierre | Notas |
|------|--------|--------------|-------|
| Fase 0 — Arquitectura | 🟢 Completada | 2026-06-26 | Validada por el cliente |
| Fase 1 — Cimientos | 🟢 Completada | 2026-06-26 | Auth + usuarios + infra |
| Fase 2 — Diccionario | 🟢 Completada | 2026-06-27 | Primer módulo de contenido |
| Fase 3 — Guías + Drive | 🟢 Completada | 2026-06-27 | Clases, sync Drive, entregas |
| Fase 4 — Multimedia | 🟢 Completada | 2026-06-27 | Leyendas y material bilingüe |
| Fase 5 — Juegos | 🟢 Completada | 2026-06-27 | Framework + word-meaning |
| Fase 6 — Información | ⚪ | — | |
| Fase 7 — Hardening + Deploy | ⚪ | — | |
