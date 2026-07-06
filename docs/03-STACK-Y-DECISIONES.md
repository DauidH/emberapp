# 03 · Stack tecnológico y decisiones (ADR)

Este documento explica **qué** tecnología usamos y, sobre todo, **por qué**. Cada
decisión relevante se registra como ADR (*Architecture Decision Record*).

---

## 1. Stack confirmado por el cliente

| Área | Tecnología | Nota |
|------|------------|------|
| Frontend | **React** + **React Router** + **TailwindCSS** | SPA responsiva |
| Backend | **NestJS** | API REST |
| Base de datos | **MariaDB** | Relacional |
| Archivos pesados | **Google Drive API** | Guías y respuestas |
| Autenticación | **Google OAuth 2.0** | Identidad |
| Infraestructura | **Ubuntu + Coolify (Docker)** | Despliegue |

---

## 2. Decisiones validadas ✅ (2026-06-26)

El cliente validó la arquitectura y resolvió las decisiones abiertas:

| ID | Decisión | Resultado confirmado |
|----|----------|----------------------|
| **D-1** | Lenguaje | **TypeScript** en backend y frontend |
| **D-2** | ORM | **Prisma** sobre MariaDB |
| **D-3** | PDFs de "Información" | Servidor propio (recomendación vigente) |
| **D-4** | Credencial Drive | **Service Account** |
| **D-5** | Login | **Solo Google + acceso de emergencia** admin/superadmin |

> A partir de aquí, toda la implementación asume estas decisiones. El detalle y
> la justificación original de cada una se conserva abajo como referencia.

---

### D-1. JavaScript vs TypeScript  ⭐ (la más importante) — ✅ TypeScript

El cliente indicó "JavaScript" tanto para React como para NestJS. **Como
arquitecto, mi recomendación fuerte es usar TypeScript**, por estas razones:

- **NestJS está construido sobre TypeScript.** Sus decoradores, inyección de
  dependencias y DTOs (`class-validator`) funcionan de forma natural con TS.
  Usar JS "puro" obliga a workarounds y se pierde la mejor parte del framework.
- **Menos bugs en producción:** el tipado detecta errores en tiempo de
  compilación (campos mal escritos, contratos de API rotos, etc.).
- **Mejor mantenibilidad y autocompletado**, clave en un proyecto que crecerá
  módulo a módulo y que debe ser entendible al 100%.
- **Contratos compartidos:** podemos compartir los tipos de los DTOs entre back
  y front, garantizando que ambos "hablen el mismo idioma".

**Opciones:**
- **(A) Recomendada:** TypeScript en backend y frontend.
- **(B)** TypeScript solo en backend (NestJS), JavaScript en frontend.
- **(C)** JavaScript en ambos (tal como se pidió literalmente).

> 👉 **Necesito que elijas A, B o C.** El resto de la documentación está escrita
> de forma agnóstica, pero la estructura de carpetas asume la opción **A** por
> defecto (se adapta fácilmente si eliges otra). Esta decisión se registrará en
> el [`CHANGELOG.md`](CHANGELOG.md).

### D-2. ORM del backend
Recomendación: **Prisma** o **TypeORM** sobre MariaDB.
- **Prisma:** DX excelente, migraciones claras, type-safety fuerte. (Recomendado si vamos con TS).
- **TypeORM:** integración "oficial" con NestJS, patrón repositorio.
- **Opción C (JS puro):** Sequelize o Knex.

### D-3. Almacenamiento de los PDFs de "Información" (manuales)
¿Servidor propio o Google Drive? Recomendación: **servidor propio** (son pocos,
estáticos y no requieren el flujo de Drive).

### D-4. Tipo de credencial de Google Drive
Dos modelos posibles (detalle en [`09-GOOGLE-DRIVE.md`](09-GOOGLE-DRIVE.md)):
- **Service Account** (cuenta de servicio): la app actúa como una identidad
  propia; el docente comparte sus carpetas con esa cuenta. *Recomendado* por
  simplicidad operativa.
- **OAuth por usuario**: cada docente conecta su propia cuenta de Drive (más
  complejo: refresh tokens por usuario).

### D-5. ¿Se permite login solo con Google o también email/clave?
Recomendación: **solo Google OAuth** para alumnos/docentes, y un **acceso de
emergencia** para Superadmin/Admin (ver [`08`](08-AUTENTICACION-Y-ROLES.md)).

---

## 3. Registro de decisiones (ADR)

### ADR-001 — Arquitectura cliente-servidor desacoplada (SPA + API REST)
- **Estado:** Aceptada.
- **Contexto:** Se necesita una web moderna, mantenible y con posibilidad de
  futuros clientes.
- **Decisión:** React SPA consumiendo una API REST de NestJS, desacoplados.
- **Consecuencias:** +flexibilidad, +escalabilidad, +testabilidad; −requiere
  gestionar CORS y autenticación por token.

### ADR-002 — MariaDB como base de datos relacional
- **Estado:** Aceptada (definida por el cliente).
- **Contexto:** El dominio es altamente relacional (usuarios↔clases↔entregas↔
  calificaciones; categorías↔contenidos).
- **Decisión:** MariaDB.
- **Consecuencias:** Integridad referencial fuerte; usaremos claves foráneas,
  índices y migraciones versionadas.

### ADR-003 — Almacenamiento híbrido (servidor + Google Drive)
- **Estado:** Aceptada.
- **Decisión:** imágenes/audios en servidor; guías/respuestas en Drive.
- **Consecuencias:** dos rutas de archivos; abstraeremos el acceso con un
  `StorageModule` (servidor) y un `DriveModule` (Drive) para no acoplar la
  lógica de negocio al proveedor.

### ADR-004 — Autenticación con Google OAuth + sesión JWT propia
- **Estado:** Aceptada.
- **Decisión:** Google verifica identidad; EmberApp emite su propio JWT con el
  rol del usuario para autorizar peticiones.
- **Consecuencias:** desacopla la sesión de Google; permite roles internos.

### ADR-005 — Versionado de la API (`/api/v1`)
- **Estado:** Aceptada.
- **Decisión:** prefijo de versión en todas las rutas.
- **Consecuencias:** permite evolucionar la API sin romper clientes existentes.

### ADR-006 — Contenido 100% dinámico
- **Estado:** Aceptada (requisito del cliente).
- **Decisión:** ningún texto/categoría/manual hardcodeado; todo en BD/archivos.
- **Consecuencias:** se requieren tablas de configuración y un panel admin robusto.

### ADR-007 — Soft delete + ordenamiento + activación en contenido administrable
- **Estado:** Propuesta.
- **Decisión:** las entidades administrables (categorías, palabras, etc.) tendrán
  `is_active`, `sort_order` y borrado lógico (`deleted_at`) donde aplique.
- **Consecuencias:** se puede desactivar/reordenar sin perder datos ni romper
  referencias históricas (p. ej. una entrega que apuntaba a una guía vieja).

---

## 4. Librerías candidatas (sujetas a validación)

| Necesidad | Frontend | Backend |
|-----------|----------|---------|
| HTTP | `fetch`/`axios` + React Query (TanStack) | — |
| Formularios | React Hook Form + Zod | — |
| Estado servidor | TanStack Query (caché, reintentos) | — |
| Validación | Zod | `class-validator` + `class-transformer` |
| Auth | `@react-oauth/google` | `passport`, `passport-google-oauth20`, JWT |
| ORM | — | Prisma / TypeORM |
| Drive | — | `googleapis` (cliente oficial) |
| Uploads | — | `@nestjs/platform-express` (Multer) + `sharp` (imágenes) |
| Docs API | — | Swagger (`@nestjs/swagger`) |
| Tests | Vitest + Testing Library | Jest + Supertest |
| Lint/format | ESLint + Prettier | ESLint + Prettier |

> Las versiones exactas se fijarán al instalar (siempre la última estable),
> nunca inventadas. Esta tabla es orientativa y se confirmará en la Fase 1.

---

## 5. Principios de código que seguiremos

- **Clean Architecture / capas:** controladores finos, lógica en servicios,
  acceso a datos en repositorios.
- **DTOs siempre:** nada de objetos crudos del request entrando al dominio.
- **Componentes React reutilizables y "tontos" cuando sea posible** (presentación
  separada de la lógica/estado).
- **Nombres en inglés** para el código; comentarios solo cuando explican el
  *porqué*, no el *qué*.
- **Una responsabilidad por archivo/función.**
- **Errores tipados y manejados** (filtros de excepción en NestJS, error
  boundaries en React).
