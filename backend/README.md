# EmberApp Backend

API REST construida con **NestJS + TypeScript + Prisma + MariaDB**.

## Requisitos

- Node.js 20+ (recomendado 20.19+)
- MariaDB (vía Docker o instalación local)

## Arranque rápido (desarrollo)

```bash
# 1. Levantar MariaDB (desde la raíz del monorepo)
#    Puerto 3308 en el host (evita conflicto con MariaDB/MySQL local en 3306)
cd deploy
docker compose up -d

# 2. Configurar entorno
cd ../backend
cp .env.example .env   # ajustar si es necesario

# 3. Migraciones y seed
npm run prisma:migrate
npm run prisma:seed

# 4. Iniciar API
npm run start:dev
```

- API: http://localhost:3000/api/v1
- Swagger: http://localhost:3000/api/docs
- Health: http://localhost:3000/api/v1/health

## Scripts

| Script | Descripción |
|--------|-------------|
| `npm run start:dev` | Desarrollo con hot-reload |
| `npm run build` | Compilar a `dist/` |
| `npm run prisma:migrate` | Aplicar migraciones |
| `npm run prisma:seed` | Roles, settings y superadmin |

## Fase 1 — Módulos implementados

- `auth` — Google OAuth, JWT, refresh, login admin de emergencia
- `users` — CRUD (sin exponer superadmin), dashboard
- `health` — estado del servicio y BD
- `database` — Prisma global

> Ver documentación completa en [`../docs/`](../docs/).
