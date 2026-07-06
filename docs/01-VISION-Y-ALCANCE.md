# 01 · Visión y alcance

## 1. ¿Qué es EmberApp?

EmberApp es una **plataforma web educativa** para el aprendizaje y la
preservación del idioma **Emberá** (lengua indígena). Reemplaza a una aplicación
Android previa, reconstruyéndola como una web moderna, responsiva y
administrable en su totalidad.

> **Importante:** no se copia la app Android. Se rediseña la experiencia y la
> arquitectura desde cero con criterios profesionales. La app Android solo sirve
> como referencia del *contenido* y de las *funcionalidades esperadas*.

## 2. Propósito

- Facilitar el aprendizaje del Emberá a estudiantes, guiados por docentes.
- Centralizar y digitalizar material educativo (guías, diccionario, leyendas,
  audios, juegos).
- Permitir que **personal no técnico** administre el 100% del contenido desde un
  panel, sin tocar código ni base de datos.

## 3. Usuarios objetivo (roles)

| Rol | Descripción breve |
|-----|-------------------|
| **Superadministrador** | Dueño absoluto del sistema. Oculto: nadie sabe que existe. Por encima del Administrador. |
| **Administrador** | Control total funcional de la app y su contenido. |
| **Docente** | Sube guías/actividades, asigna estudiantes a su clase, califica y comenta. |
| **Estudiante** | Consume contenido, desarrolla actividades, entrega respuestas, juega. |

> El detalle de permisos por rol está en
> [`08-AUTENTICACION-Y-ROLES.md`](08-AUTENTICACION-Y-ROLES.md).

## 4. Alcance funcional (qué SÍ hace)

### Módulo 1 — Guías
- Categorías dinámicas (crear/editar/eliminar/ordenar/activar).
- Guías = archivos (PDF u otros) leídos automáticamente desde una **carpeta de
  Google Drive** asociada por el administrador/docente.
- Flujo de entrega: el estudiante descarga, resuelve y sube su solución, que se
  deposita en **otra carpeta de Drive** (carpeta de respuestas).
- Calificaciones y comentarios **por estudiante** sobre cada entrega.

### Módulo 2 — Diccionario
- Categorías dinámicas (Animales, Colores, Números, etc.).
- Palabras con: Español, Emberá, imagen, audio español, audio emberá.
- Gestión completa (crear/editar/eliminar/mover entre categorías).
- Archivos (imágenes/audios) **alojados en el servidor propio**, no en Drive.

### Módulo 3 — Multimedia
- **A) Material educativo** (leyendas, territorios…): título, imagen, texto ES,
  texto Emberá, audio ES, audio Emberá.
- **B) Juegos didácticos** con puntaje (no son videojuegos). Arquitectura
  flexible para añadir juegos nuevos. La lógica específica se diseñará después.

### Módulo 4 — Información
- Manual de usuario (ES y Emberá) en PDF, derechos y créditos. Configurables.

### Panel administrativo
- Gestión de: usuarios, categorías, guías, diccionario, palabras, audios,
  imágenes, multimedia, juegos, PDFs, configuraciones y Google Drive.

## 5. Fuera de alcance (por ahora)

- App móvil nativa (la web será responsiva; un futuro PWA es opcional).
- Lógica detallada de cada juego (solo se prepara la arquitectura flexible).
- Mensajería/chat en tiempo real entre docente y estudiante.
- Pagos o monetización.
- Internacionalización a otros idiomas además de Español/Emberá.

> Estos puntos se registran para que el alcance quede explícito y se puedan
> incorporar en fases futuras sin sorpresas.

## 6. Requisitos no funcionales clave

| Requisito | Objetivo |
|-----------|----------|
| **Dinamismo total** | 0 contenido hardcodeado. Todo desde BD/servidor/Drive. |
| **Mantenibilidad** | Código modular, limpio y documentado. |
| **Escalabilidad** | Soportar crecimiento de usuarios y contenido sin rediseño. |
| **Seguridad** | OAuth + JWT, autorización por rol en backend, validación de entradas. |
| **Usabilidad** | UI moderna, accesible y responsiva (móvil/tablet/desktop). |
| **Observabilidad** | Logs, auditoría de acciones administrativas, manejo de errores. |
| **Portabilidad** | Despliegue reproducible con Docker/Coolify. |

## 7. Glosario rápido

- **Guía:** archivo (normalmente PDF) con una actividad educativa, alojado en Drive.
- **Entrega/Respuesta:** archivo que el estudiante sube como solución a una guía.
- **Palabra:** entrada del diccionario (ES/Emberá + imagen + audios).
- **Contenido multimedia:** leyenda o material con textos y audios bilingües.

> Glosario completo en [`15-GLOSARIO.md`](15-GLOSARIO.md).
