# 07 · Diseño de la API REST

## 1. Principios de la API

- **Prefijo y versión:** todas las rutas bajo `/api/v1` (ADR-005).
- **REST orientado a recursos:** sustantivos en plural, verbos HTTP semánticos.
- **Stateless:** cada petición lleva su `Authorization: Bearer <JWT>`.
- **Formato uniforme de respuesta:**
  ```json
  { "data": { ... }, "meta": { "page": 1, "limit": 20, "total": 134 } }
  ```
- **Formato uniforme de error:**
  ```json
  { "statusCode": 403, "errorCode": "FORBIDDEN", "message": "No autorizado", "path": "/api/v1/...", "timestamp": "..." }
  ```
- **Paginación:** `?page=&limit=`; **filtros:** `?search=&isActive=`;
  **orden:** `?sort=sort_order&order=asc`.
- **Idempotencia:** `PUT` reemplaza, `PATCH` actualiza parcial, `DELETE` borra
  (lógico donde aplique).
- **Documentación viva:** Swagger en `/api/docs`.

### Códigos HTTP usados
`200` OK · `201` Creado · `204` Sin contenido · `400` Validación · `401` No
autenticado · `403` Sin permiso · `404` No existe · `409` Conflicto · `422`
Entidad no procesable · `429` Rate limit · `500` Error interno.

---

## 2. Convención de permisos por endpoint

Cada endpoint indica los roles permitidos. Leyenda: **SA**=Superadmin,
**AD**=Admin, **DO**=Docente, **ES**=Estudiante, **Pub**=público.

> La autorización se valida **siempre en el backend** (guards), nunca confiando
> en el frontend.

---

## 3. Autenticación — `/auth`

| Método | Ruta | Descripción | Roles |
|--------|------|-------------|-------|
| GET | `/auth/google` | Inicia login con Google (redirect) | Pub |
| GET | `/auth/google/callback` | Callback OAuth → emite JWT | Pub |
| POST | `/auth/refresh` | Renueva access token con refresh token | Autenticado |
| POST | `/auth/logout` | Revoca refresh token | Autenticado |
| GET | `/auth/me` | Perfil + rol del usuario actual | Autenticado |
| POST | `/auth/admin/login` | Acceso de emergencia admin/superadmin (email+clave) | Pub (restringido) |

> Detalle del flujo en [`08-AUTENTICACION-Y-ROLES.md`](08-AUTENTICACION-Y-ROLES.md).

---

## 4. Usuarios — `/users`

| Método | Ruta | Descripción | Roles |
|--------|------|-------------|-------|
| GET | `/users` | Listar (paginado, filtros) | SA, AD |
| POST | `/users` | Crear usuario / asignar rol | SA, AD |
| GET | `/users/:id` | Detalle | SA, AD |
| PATCH | `/users/:id` | Editar (rol, datos, activo) | SA, AD |
| DELETE | `/users/:id` | Desactivar (borrado lógico) | SA, AD |
| GET | `/users/me/dashboard` | Resumen del usuario actual | Autenticado |

> El Superadmin nunca aparece en listados visibles para el Admin (ver doc 08).

---

## 5. Clases — `/classes`

| Método | Ruta | Descripción | Roles |
|--------|------|-------------|-------|
| GET | `/classes` | Listar clases (Admin: todas; Docente: las suyas) | AD, DO |
| POST | `/classes` | Crear clase | AD, DO |
| GET | `/classes/:id` | Detalle | AD, DO(dueño) |
| PATCH | `/classes/:id` | Editar | AD, DO(dueño) |
| DELETE | `/classes/:id` | Eliminar | AD, DO(dueño) |
| GET | `/classes/:id/students` | Estudiantes de la clase | AD, DO(dueño) |
| POST | `/classes/:id/students` | Asignar estudiante(s) | AD, DO(dueño) |
| DELETE | `/classes/:id/students/:studentId` | Quitar estudiante | AD, DO(dueño) |

---

## 6. Categorías — `/categories`

> Sirve a los 3 módulos vía `?type=guide|dictionary|multimedia`.

| Método | Ruta | Descripción | Roles |
|--------|------|-------------|-------|
| GET | `/categories?type=` | Listar por tipo (ordenadas) | Autenticado |
| POST | `/categories` | Crear | AD (DO para guías de su ámbito) |
| GET | `/categories/:id` | Detalle | Autenticado |
| PATCH | `/categories/:id` | Editar | AD/DO |
| DELETE | `/categories/:id` | Eliminar (lógico) | AD |
| PATCH | `/categories/reorder` | Reordenar (lista de ids) | AD/DO |
| PATCH | `/categories/:id/toggle` | Activar/desactivar | AD/DO |

---

## 7. Módulo Guías — `/guides`

| Método | Ruta | Descripción | Roles |
|--------|------|-------------|-------|
| GET | `/categories/:categoryId/guides` | Guías de una categoría | Autenticado |
| POST | `/guides/sync` | Sincronizar guías desde Drive (carpeta de la categoría) | AD, DO |
| GET | `/guides/:id` | Detalle (links de Drive) | Autenticado |
| PATCH | `/guides/:id` | Editar metadatos (título, orden, activo) | AD, DO |
| DELETE | `/guides/:id` | Desactivar | AD, DO |
| GET | `/guides/:id/download` | Obtener enlace/stream de descarga | ES (de su docente), DO, AD |

### Entregas y calificaciones — `/submissions`

| Método | Ruta | Descripción | Roles |
|--------|------|-------------|-------|
| POST | `/guides/:id/submissions` | Estudiante sube su respuesta (→ Drive carpeta B) | ES |
| GET | `/guides/:id/submissions` | Entregas de una guía (Docente: de sus estudiantes) | DO, AD |
| GET | `/submissions/mine` | Mis entregas (estudiante) | ES |
| GET | `/submissions/:id` | Detalle (dueño o su docente) | ES(dueño), DO, AD |
| POST | `/submissions/:id/grade` | Calificar | DO, AD |
| PATCH | `/submissions/:id/grade` | Editar calificación | DO, AD |
| GET | `/submissions/:id/comments` | Listar comentarios | ES(dueño), DO, AD |
| POST | `/submissions/:id/comments` | Comentar | ES(dueño), DO, AD |

---

## 8. Módulo Diccionario — `/dictionary`

| Método | Ruta | Descripción | Roles |
|--------|------|-------------|-------|
| GET | `/dictionary/categories` | Categorías de diccionario | Autenticado |
| GET | `/dictionary/categories/:id/words` | Palabras de una categoría | Autenticado |
| POST | `/dictionary/words` | Crear palabra (multipart: textos + imagen + audios) | AD |
| GET | `/dictionary/words/:id` | Detalle | Autenticado |
| PATCH | `/dictionary/words/:id` | Editar (incluye cambiar archivos / mover categoría) | AD |
| DELETE | `/dictionary/words/:id` | Eliminar (lógico) | AD |
| PATCH | `/dictionary/words/reorder` | Reordenar | AD |

> Las subidas de imagen/audio van como `multipart/form-data`. El backend guarda
> en `/uploads` y crea filas en `media_assets`.

---

## 9. Módulo Multimedia — `/multimedia`

### A) Material educativo — `/multimedia/contents`

| Método | Ruta | Descripción | Roles |
|--------|------|-------------|-------|
| GET | `/multimedia/contents` | Listar (filtro por categoría) | Autenticado |
| POST | `/multimedia/contents` | Crear (textos + imagen + audios) | AD |
| GET | `/multimedia/contents/:id` | Detalle | Autenticado |
| PATCH | `/multimedia/contents/:id` | Editar | AD |
| DELETE | `/multimedia/contents/:id` | Eliminar (lógico) | AD |

### B) Juegos — `/games`

| Método | Ruta | Descripción | Roles |
|--------|------|-------------|-------|
| GET | `/games` | Listar juegos activos | Autenticado |
| POST | `/games` | Crear/registrar juego (code + config) | AD |
| GET | `/games/:id` | Detalle + config | Autenticado |
| PATCH | `/games/:id` | Editar config/activación | AD |
| DELETE | `/games/:id` | Desactivar | AD |
| POST | `/games/:id/scores` | Registrar puntaje de una sesión | ES |
| GET | `/games/:id/scores/mine` | Mis puntajes | ES |
| GET | `/games/:id/leaderboard` | Ranking | Autenticado |

---

## 10. Módulo Información — `/info`

| Método | Ruta | Descripción | Roles |
|--------|------|-------------|-------|
| GET | `/info` | Listar items (manuales, derechos, créditos) | Pub/Autenticado |
| GET | `/info/:type` | Obtener uno (`manual_es`, `rights`...) | Pub/Autenticado |
| POST | `/info` | Crear/actualizar item (PDF o texto) | AD |
| PATCH | `/info/:id` | Editar | AD |
| DELETE | `/info/:id` | Eliminar | AD |

---

## 11. Archivos / Media — `/media`

| Método | Ruta | Descripción | Roles |
|--------|------|-------------|-------|
| POST | `/media/upload` | Subir archivo genérico (imagen/audio/pdf) | AD, DO |
| GET | `/media/:id` | Metadatos del asset | Autenticado |
| DELETE | `/media/:id` | Eliminar asset (si no está referenciado) | AD |

> Los binarios se sirven como estáticos (`/uploads/...`) o vía URL firmada según
> la decisión de privacidad (ver doc 13).

---

## 12. Google Drive (config) — `/integrations/drive`

| Método | Ruta | Descripción | Roles |
|--------|------|-------------|-------|
| GET | `/integrations/drive/status` | Estado de conexión / cuenta | AD |
| POST | `/integrations/drive/folders/validate` | Validar acceso a una carpeta | AD, DO |
| GET | `/integrations/drive/folders/:id/files` | Listar archivos de una carpeta | AD, DO |

> Detalle en [`09-GOOGLE-DRIVE.md`](09-GOOGLE-DRIVE.md).

---

## 13. Configuración — `/settings`

| Método | Ruta | Descripción | Roles |
|--------|------|-------------|-------|
| GET | `/settings` | Listar configuración | AD |
| GET | `/settings/public` | Config pública (nombre app, etc.) | Pub |
| PUT | `/settings/:key` | Actualizar un valor | AD (algunas solo SA) |

---

## 14. Auditoría — `/audit`

| Método | Ruta | Descripción | Roles |
|--------|------|-------------|-------|
| GET | `/audit` | Consultar logs (filtros por usuario/entidad/fecha) | SA, AD |

---

## 15. Resumen de superficie de la API

```mermaid
flowchart LR
    subgraph Público
        A1[/auth/]
        I1[/info público/]
        S1[/settings/public/]
    end
    subgraph Autenticado
        U[/users/me/]
        DI[/dictionary/]
        MU[/multimedia/]
        GA[/games/]
        GU[/guides ver/]
    end
    subgraph Docente
        CL[/classes/]
        SUB[/submissions calificar/]
        SY[/guides/sync/]
    end
    subgraph Admin
        UAD[/users/]
        CAT[/categories CRUD/]
        SET[/settings/]
        DRV[/integrations/drive/]
        AUD[/audit/]
    end
```

> Esta superficie cubre los 4 módulos, el panel admin y las integraciones. Se
> ampliará con detalle de request/response (DTOs) en cada fase de desarrollo.
