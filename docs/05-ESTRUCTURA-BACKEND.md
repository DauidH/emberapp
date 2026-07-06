# 05 · Estructura de carpetas — Backend (NestJS)

## 1. Enfoque: modular por dominio

NestJS ya promueve la organización en **módulos**. Cada módulo de negocio agrupa:
`controller` (rutas HTTP), `service` (lógica), `entity` (BD), `dto` (validación)
y opcionalmente `repository`. Esto cumple separación de responsabilidades y
permite desarrollar/desplegar/testar un módulo sin afectar a los demás.

```mermaid
flowchart LR
    Controller -->|llama| Service
    Service -->|usa| Repository
    Repository -->|mapea| Entity
    Controller -->|valida con| DTO
    Service -->|orquesta| External["Drive / Storage"]
```

- **Controller:** fino. Solo recibe la petición, valida (vía DTO) y delega.
- **Service:** contiene la lógica de negocio y reglas. No conoce HTTP.
- **Repository/Entity:** acceso y mapeo a MariaDB.
- **DTO:** define y valida la forma de los datos de entrada/salida.

## 2. Árbol propuesto del Backend

> Extensiones `.ts` asumiendo TypeScript (decisión D-1, recomendada).

```
backend/
├── package.json
├── tsconfig.json
├── nest-cli.json
├── .env.example                 # DB_*, JWT_*, GOOGLE_*, UPLOADS_DIR...
├── .eslintrc / .prettierrc
├── prisma/                      # (si se elige Prisma)
│   ├── schema.prisma            # modelo de datos versionado
│   └── migrations/
├── test/                        # tests e2e
└── src/
    ├── main.ts                  # bootstrap (CORS, prefijo /api/v1, Swagger, pipes)
    ├── app.module.ts            # módulo raíz que importa todos los demás
    │
    ├── config/                  # configuración tipada y validada
    │   ├── configuration.ts     # carga variables de entorno
    │   ├── env.validation.ts    # valida que existan las variables críticas
    │   └── index.ts
    │
    ├── common/                  # transversal (no es un dominio)
    │   ├── decorators/          # @CurrentUser(), @Roles()
    │   ├── guards/              # JwtAuthGuard, RolesGuard, ResourceOwnerGuard
    │   ├── interceptors/        # LoggingInterceptor, TransformResponse
    │   ├── filters/             # AllExceptionsFilter (errores uniformes)
    │   ├── pipes/               # ValidationPipe global, ParseId
    │   ├── dto/                 # PaginationDto, BaseResponseDto
    │   └── utils/
    │
    ├── database/
    │   ├── database.module.ts   # conexión a MariaDB (Prisma/TypeORM)
    │   └── seed/                # datos iniciales (roles, superadmin)
    │
    ├── modules/                 # ⭐ dominios de negocio
    │   ├── auth/
    │   │   ├── auth.module.ts
    │   │   ├── auth.controller.ts        # /auth/google, /auth/refresh...
    │   │   ├── auth.service.ts
    │   │   ├── strategies/               # google.strategy.ts, jwt.strategy.ts
    │   │   ├── guards/
    │   │   └── dto/
    │   │
    │   ├── users/
    │   │   ├── users.module.ts
    │   │   ├── users.controller.ts
    │   │   ├── users.service.ts
    │   │   ├── entities/user.entity.ts
    │   │   └── dto/ (create-user.dto.ts, update-user.dto.ts...)
    │   │
    │   ├── roles/                # roles y permisos (RBAC)
    │   │
    │   ├── classes/              # clases/grupos: docente ↔ estudiantes
    │   │   ├── classes.controller.ts     # asignar estudiantes, listar mi clase
    │   │   └── ...
    │   │
    │   ├── categories/           # categorías genéricas (con "tipo": guide|dictionary)
    │   │   └── ...               # CRUD + ordenar + activar/desactivar
    │   │
    │   ├── guides/               # Módulo 1 (metadatos de guías + Drive)
    │   │   ├── guides.controller.ts
    │   │   ├── guides.service.ts
    │   │   ├── entities/guide.entity.ts
    │   │   └── dto/
    │   │
    │   ├── submissions/          # entregas de estudiantes + calificaciones
    │   │   ├── submissions.controller.ts # subir respuesta, calificar, comentar
    │   │   ├── submissions.service.ts
    │   │   ├── entities/ (submission.entity.ts, grade.entity.ts)
    │   │   └── dto/
    │   │
    │   ├── dictionary/           # Módulo 2 (categorías + palabras)
    │   │   ├── dictionary.controller.ts
    │   │   ├── dictionary.service.ts
    │   │   ├── entities/word.entity.ts
    │   │   └── dto/
    │   │
    │   ├── multimedia/           # Módulo 3A (material educativo)
    │   │   └── ...
    │   │
    │   ├── games/                # Módulo 3B (juegos + puntajes)
    │   │   ├── games.controller.ts
    │   │   ├── games.service.ts
    │   │   ├── entities/ (game.entity.ts, game-score.entity.ts)
    │   │   └── dto/
    │   │
    │   ├── info/                 # Módulo 4 (manuales, derechos, créditos)
    │   │   └── ...
    │   │
    │   └── settings/             # configuración global dinámica (clave-valor)
    │       └── ...
    │
    ├── integrations/             # servicios externos (aislados del dominio)
    │   ├── google-drive/
    │   │   ├── drive.module.ts
    │   │   ├── drive.service.ts          # listFiles, uploadFile, getFile...
    │   │   └── dto/
    │   └── storage/                      # archivos en servidor
    │       ├── storage.module.ts
    │       ├── storage.service.ts        # save, delete, getPublicUrl
    │       └── image-processing.service.ts (sharp: resize/optimize)
    │
    ├── audit/                    # registro de acciones sensibles
    │   ├── audit.module.ts
    │   ├── audit.service.ts
    │   └── entities/audit-log.entity.ts
    │
    └── uploads/                  # (volumen) archivos servidos estáticamente
        ├── images/
        └── audio/
```

## 3. Convenciones del backend

| Tema | Convención |
|------|------------|
| Prefijo de rutas | `/api/v1/...` (ver ADR-005) |
| Validación | `class-validator` en DTOs + `ValidationPipe` global |
| Autorización | `JwtAuthGuard` + `RolesGuard` + guard de propiedad de recurso |
| Respuestas | formato uniforme `{ data, meta }`; errores uniformes vía filtro |
| Paginación | `?page=&limit=` con `PaginationDto`; respuesta con `meta.total` |
| Nombres | módulos en plural (`users`, `guides`); archivos `kebab-case` |
| Documentación | Swagger autogenerado en `/api/docs` |
| Migraciones | versionadas en `prisma/migrations` (o TypeORM migrations) |
| Logs | interceptor de logging + niveles; nunca loguear secretos/tokens |
| Subidas | Multer con límites de tamaño y validación de MIME |

## 4. Capas y dependencias permitidas

```mermaid
flowchart TB
    HTTP["Controllers (HTTP)"] --> SVC["Services (dominio)"]
    SVC --> REPO["Repositories (datos)"]
    SVC --> INT["Integrations (Drive/Storage)"]
    REPO --> DB[("MariaDB")]
    INT --> EXT["Google Drive / FS"]
```

Regla de oro: **las dependencias apuntan hacia adentro**. Los controladores
dependen de servicios; los servicios de repositorios e integraciones. Nunca al
revés. Los módulos de negocio **no** conocen detalles de Google Drive: lo usan a
través de `DriveService`, lo que permite cambiar de proveedor sin reescribir el
dominio.

## 5. Manejo uniforme de errores

- `AllExceptionsFilter` convierte cualquier excepción en una respuesta JSON
  consistente: `{ statusCode, message, errorCode, timestamp, path }`.
- Excepciones de negocio tipadas (`NotFoundException`, `ForbiddenException`,
  `ConflictException`, etc.) en los servicios.
- Nunca se filtran detalles internos (stack traces) al cliente en producción.

## 6. Seguridad a nivel de backend (resumen)

- Guards de autenticación y rol en cada endpoint protegido.
- Guard de **propiedad de recurso** (ej.: un estudiante solo accede a *sus*
  entregas; un docente solo a las de *sus* estudiantes).
- Rate limiting (`@nestjs/throttler`) en endpoints sensibles (login, uploads).
- Helmet + CORS configurado para el dominio del frontend.
- Detalle en [`08-AUTENTICACION-Y-ROLES.md`](08-AUTENTICACION-Y-ROLES.md).
