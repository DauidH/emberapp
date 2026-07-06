# 10 · Diseño del panel administrativo

## 1. Propósito

El panel es la herramienta para que **personal no técnico** administre el 100%
del contenido dinámico de EmberApp: usuarios, categorías, guías, diccionario,
multimedia, juegos, PDFs, configuración y Google Drive. Cero edición de código
o base de datos a mano.

---

## 2. Acceso por rol

```mermaid
flowchart TD
    Login --> Rol{Rol}
    Rol -- Superadmin --> SA["Panel completo + gestión de Admins + auditoría + settings críticos + modo mantenimiento"]
    Rol -- Admin --> AD["Panel completo (sin ver al Superadmin)"]
    Rol -- Docente --> DO["Panel docente: sus clases, estudiantes, guías, calificaciones"]
    Rol -- Estudiante --> ES["Sin panel admin (solo app de usuario)"]
```

- **Superadmin/Admin:** acceso a todo el panel (Admin no ve al Superadmin).
- **Docente:** un subconjunto del panel acotado a *sus* clases y estudiantes.
- **Estudiante:** no entra al panel.

---

## 3. Estructura de navegación (Admin/Superadmin)

```
🛠️ Panel
├── 📊 Dashboard                (resumen: usuarios, contenidos, actividad)
├── 👥 Usuarios                 (CRUD, roles, activar/desactivar)
│     └── (Superadmin) Admins   (solo SA)
├── 🗂️ Categorías               (por módulo, ordenar, activar)
├── 📚 Guías
│     ├── Carpetas Drive        (asociar/validar carpeta A y B)
│     ├── Sincronizar           (traer archivos desde Drive)
│     └── Entregas y notas      (ver/calificar)
├── 📖 Diccionario
│     ├── Categorías
│     └── Palabras              (textos + imagen + audios, mover, ordenar)
├── 🎬 Multimedia
│     ├── Material educativo    (leyendas: textos + imagen + audios)
│     └── Juegos                (registrar, configurar, activar)
├── ℹ️ Información               (manuales PDF, derechos, créditos)
├── ⚙️ Configuración            (settings dinámicos, datos de la app)
├── 🔗 Google Drive             (estado, cuenta de servicio, carpetas por defecto)
└── 📝 Auditoría                (registro de acciones; SA/AD)
```

## 4. Panel del Docente (vista acotada)

```
🛠️ Panel docente
├── 📊 Mi resumen               (mis clases, entregas pendientes de calificar)
├── 🏫 Mis clases               (crear, editar)
│     └── Estudiantes           (asignar/quitar, ver lista)
├── 📚 Mis guías
│     ├── Carpeta Drive         (asociar carpeta A/B de su clase)
│     └── Sincronizar
└── ✅ Calificaciones           (entregas de sus alumnos: calificar + comentar)
```

---

## 5. Patrones de UI reutilizables

Para mantener consistencia y acelerar el desarrollo, el panel se construye con
**componentes genéricos** parametrizables (ver `features/admin/components` en
[`04-ESTRUCTURA-FRONTEND.md`](04-ESTRUCTURA-FRONTEND.md)):

| Componente | Uso |
|-----------|-----|
| `DataTable` | Listados con paginación, búsqueda, filtros, orden |
| `CrudForm` | Formularios crear/editar con validación (React Hook Form + Zod) |
| `OrderableList` | Reordenar por drag & drop (categorías, palabras, guías) |
| `ToggleActive` | Activar/desactivar inline |
| `ConfirmDialog` | Confirmar acciones destructivas |
| `FileUpload` | Subir imagen/audio/PDF con previsualización |
| `AudioRecorder/Player` | Grabar/escuchar audios (ES/Emberá) |
| `DriveFolderPicker` | Validar e introducir ID/URL de carpeta de Drive |
| `EmptyState` / `LoadingState` / `ErrorState` | Estados de carga/vacío/error |

> Reutilizar estos bloques cumple "componentes reutilizables" y reduce errores:
> cada módulo de gestión es básicamente `DataTable` + `CrudForm` + acciones.

---

## 6. Flujo típico de gestión (ejemplo: crear palabra del diccionario)

```mermaid
sequenceDiagram
    participant Adm as Admin
    participant FE as Panel (React)
    participant BE as Backend
    participant ST as Storage (servidor)
    participant DB as MariaDB

    Adm->>FE: Abre "Diccionario > Palabras > Nueva"
    FE->>FE: CrudForm (es, emb, imagen, audio ES, audio Emberá)
    Adm->>FE: Completa y envía
    FE->>BE: POST /dictionary/words (multipart)
    BE->>BE: Valida DTO + tipos de archivo
    BE->>ST: Guarda imagen y audios en /uploads
    BE->>DB: Crea media_assets + word (con FKs)
    BE-->>FE: 201 Created
    FE-->>Adm: Toast de éxito + vuelve al listado
```

---

## 7. Dashboard (métricas iniciales)

- Totales: usuarios por rol, categorías, palabras, guías, contenidos, juegos.
- Actividad: entregas recientes, calificaciones pendientes, últimos puntajes.
- Estado de integraciones: conexión con Drive (OK/Error), última sincronización.

> Las métricas salen de la BD; nada hardcodeado. Pensado para crecer con más
> widgets en fases futuras.

---

## 8. Requisitos de UX del panel

- **Responsivo** (usable en tablet; el panel se usa sobre todo en desktop).
- **Accesible** (labels, foco, contraste; navegación por teclado en tablas).
- **Feedback inmediato** (toasts, estados de carga, validación en formularios).
- **Acciones destructivas confirmadas** y, donde aplique, borrado lógico
  reversible.
- **i18n-ready**: textos de UI centralizados (ES; Emberá donde corresponda).
- **Auditoría visible**: el SA/AD puede revisar quién hizo qué y cuándo.

---

## 9. Seguridad del panel

- Toda ruta del panel pasa por `RequireAuth` + `RequireRole` en el frontend,
  **y** por guards en el backend (la UI no es la fuente de verdad).
- El Admin **no** ve ni puede afectar al Superadmin (filtros server-side).
- Cada acción sensible (crear/editar/eliminar usuarios, cambiar settings,
  configurar Drive) genera un `audit_log`.
