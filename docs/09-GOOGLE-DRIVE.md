# 09 · Integración con Google Drive

## 1. Rol de Google Drive en EmberApp

Google Drive es el **almacenamiento de los archivos del flujo educativo**:

- **Carpeta A — Guías:** el administrador/docente asocia una carpeta de Drive.
  La app lee automáticamente los archivos (PDF u otros) y los muestra.
- **Carpeta B — Respuestas:** cuando un estudiante sube su solución, el archivo
  se deposita automáticamente en otra carpeta de Drive configurada.

```mermaid
flowchart LR
    A["📁 Carpeta A (Guías)"] -->|listar/sync| App
    App -->|muestra| Est["👩‍🎓 Estudiante"]
    Est -->|descarga| Guia["📄 Guía"]
    Est -->|sube respuesta| App
    App -->|deposita| B["📁 Carpeta B (Respuestas)"]
    Doc["👨‍🏫 Docente"] -->|califica/comenta| App
```

> Las imágenes y audios del Diccionario/Multimedia **NO** usan Drive: van al
> servidor (ver [`02-ARQUITECTURA.md`](02-ARQUITECTURA.md) §6).

---

## 2. Modelo de credenciales (decisión D-4)

### Opción recomendada: **Service Account** (cuenta de servicio)
La app tiene su propia identidad de Google (un "robot"). El docente/admin
**comparte** sus carpetas A y B con el email de la cuenta de servicio.

```mermaid
flowchart TB
    SA["🤖 Service Account<br/>(robot@proyecto.iam.gserviceaccount.com)"]
    Doc["👨‍🏫 Docente"] -->|comparte carpeta A y B con el robot| SA
    App["Backend NestJS"] -->|usa clave de la Service Account| SA
    SA -->|acceso a carpetas compartidas| Drive["Google Drive"]
```

**Ventajas:** no requiere que cada usuario haga OAuth de Drive; tokens estables;
operación simple; ideal para un backend.
**Requisito operativo:** el docente debe compartir sus carpetas con el email del
robot (paso documentado en el panel).

### Opción alternativa: **OAuth por usuario**
Cada docente conecta su propia cuenta de Drive (consentimiento OAuth con scope de
Drive). Más flexible pero más complejo: hay que guardar y refrescar tokens por
usuario y manejar revocaciones.

> **Recomendación:** empezar con **Service Account**. Si en el futuro se requiere
> que cada docente use su Drive personal con su propia cuota, migrar a OAuth por
> usuario. La capa `DriveService` aísla esta decisión del resto del sistema.

---

## 3. Configuración de carpetas

- A nivel de **categoría de guías** (`categories.drive_folder_id` y
  `drive_submissions_folder_id`), lo que permite que cada categoría/clase tenga
  sus propias carpetas A y B.
- Valores por defecto globales en `settings`
  (`drive.default_guides_folder`, `drive.default_submissions_folder`).
- El panel ofrece **validar la carpeta** antes de guardar
  (`POST /integrations/drive/folders/validate`): comprueba que el robot tiene
  acceso y que el ID es válido.

---

## 4. Flujo de sincronización de guías (Carpeta A → App)

```mermaid
sequenceDiagram
    participant Adm as Admin/Docente
    participant BE as Backend (DriveService)
    participant GD as Google Drive API
    participant DB as MariaDB

    Adm->>BE: POST /guides/sync (categoryId)
    BE->>DB: Lee drive_folder_id de la categoría
    BE->>GD: files.list(q: '<folder> in parents', fields...)
    GD-->>BE: [ {id, name, mimeType, links, size...} ]
    loop por cada archivo
        BE->>DB: UPSERT en guides (por drive_file_id)
    end
    BE->>DB: Marca guides ausentes como is_active=0 (o las conserva)
    BE-->>Adm: Resumen (creadas / actualizadas / inactivadas)
```

### Decisiones de sincronización
- **Upsert por `drive_file_id`:** si un archivo ya existía, se actualizan
  metadatos; si es nuevo, se crea. Esto da IDs estables para calificar.
- **Archivos eliminados en Drive:** se marcan `is_active=0` (no se borran) para
  no perder el historial de entregas/notas asociadas.
- **Cuándo sincronizar:** manual (botón en panel) y opcionalmente programado
  (cron) o vía *push notifications* de Drive (webhook `files.watch`) en fases
  avanzadas (ver doc 12).

---

## 5. Flujo de entrega de respuesta (App → Carpeta B)

```mermaid
sequenceDiagram
    participant Est as Estudiante
    participant FE as Frontend
    participant BE as Backend
    participant GD as Google Drive API
    participant DB as MariaDB

    Est->>FE: Selecciona archivo de respuesta para la guía X
    FE->>BE: POST /guides/X/submissions (multipart)
    BE->>BE: Valida tamaño/MIME + permisos (alumno de su docente)
    BE->>DB: Lee drive_submissions_folder_id (categoría de la guía)
    BE->>GD: files.create (parents: [carpeta B], nombre normalizado)
    GD-->>BE: { fileId, webViewLink }
    BE->>DB: INSERT submissions (guide_id, student_id, drive_file_id...)
    BE-->>FE: 201 Created (entrega registrada)
```

### Convención de nombres en Carpeta B
Para que el docente identifique entregas fácilmente, el archivo se renombra:
```
<guia>__<estudiante>__<fecha>__intento<n>.<ext>
ej: Oralidad-Guia2__juan.perez__2026-06-26__intento1.pdf
```
> El nombre legible facilita la revisión incluso fuera de la app, directamente en
> Drive.

---

## 6. Flujo de calificación y comentarios

```mermaid
sequenceDiagram
    participant Doc as Docente
    participant BE as Backend
    participant DB as MariaDB
    Doc->>BE: GET /guides/X/submissions (solo sus alumnos)
    BE->>DB: SELECT submissions JOIN users (alumnos del docente)
    DB-->>BE: lista de entregas
    Doc->>BE: POST /submissions/:id/grade {score, maxScore}
    BE->>DB: INSERT/UPDATE grades; submission.status='graded'
    Doc->>BE: POST /submissions/:id/comments {body}
    BE->>DB: INSERT submission_comments
    BE-->>Doc: OK (estudiante verá nota + comentarios)
```

La calificación y los comentarios son **por estudiante y por entrega**, tal como
se pidió. El estudiante consulta su nota en `/submissions/mine`.

---

## 7. Operaciones de `DriveService` (contrato)

| Operación | Descripción |
|-----------|-------------|
| `validateFolder(folderId)` | Verifica acceso y existencia |
| `listFiles(folderId)` | Lista archivos con metadatos |
| `getFileMeta(fileId)` | Metadatos de un archivo |
| `getDownloadStream(fileId)` | Stream/enlace de descarga |
| `uploadFile(folderId, file, name)` | Sube respuesta a carpeta B |
| `deleteFile(fileId)` | (opcional) eliminar |

> Todo el dominio usa **solo** este contrato. Si cambiamos de Service Account a
> OAuth por usuario, solo cambia la implementación interna.

---

## 8. Permisos y seguridad de Drive

- La clave de la Service Account es un **secret** en variables de entorno
  (gestionado por Coolify). Nunca en el repo.
- **Scope mínimo:** `drive.file` o `drive` según necesidad (preferir el más
  restrictivo que permita listar/subir en las carpetas compartidas).
- Las descargas para estudiantes se sirven **a través del backend** (con
  verificación de permisos), no exponiendo enlaces públicos de Drive sin control.
- Manejo de **cuotas y rate limits** de la API de Drive: reintentos con backoff
  exponencial y caché de listados (ver doc 12 y 13).

---

## 9. Errores y casos límite contemplados

| Caso | Manejo |
|------|--------|
| Carpeta no compartida con el robot | `validateFolder` falla → mensaje claro en panel |
| Archivo muy grande | Límite configurable; rechazo con 413/422 |
| MIME no permitido | Validación + lista blanca configurable |
| Drive caído / cuota excedida | Reintentos con backoff; encolar entrega y reintentar |
| Archivo borrado en Drive pero con entregas | Guía `is_active=0`, historial intacto |
| Reenvío del estudiante | Nuevo `attempt_number`, no pisa el anterior |
