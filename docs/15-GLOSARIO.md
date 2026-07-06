# 15 · Glosario

Términos del dominio y técnicos usados en la documentación de EmberApp.

## Dominio (negocio)

| Término | Definición |
|---------|------------|
| **Emberá** | Idioma indígena cuyo aprendizaje promueve la plataforma. |
| **Guía** | Actividad educativa, normalmente un PDF, alojada en Google Drive. |
| **Entrega / Respuesta** (submission) | Archivo que un estudiante sube como solución a una guía; se deposita en la carpeta B de Drive. |
| **Calificación** (grade) | Nota que un docente asigna a una entrega. |
| **Comentario** | Mensaje asociado a una entrega (docente o estudiante). |
| **Categoría** | Agrupador dinámico de contenido (de guías, diccionario o multimedia). |
| **Palabra** | Entrada del diccionario: texto ES, texto Emberá, imagen, audio ES, audio Emberá. |
| **Contenido multimedia** | Material educativo bilingüe (leyendas, territorios) con textos y audios. |
| **Juego** | Actividad didáctica con puntaje (no es un videojuego). |
| **Clase** | Grupo de estudiantes que un docente gestiona. |
| **Carpeta A** | Carpeta de Drive de donde se leen las guías. |
| **Carpeta B** | Carpeta de Drive donde se guardan las respuestas de los estudiantes. |

## Roles

| Término | Definición |
|---------|------------|
| **Superadministrador (SA)** | Dueño absoluto y oculto del sistema; por encima del Admin. |
| **Administrador (AD)** | Control total funcional de la app y su contenido. |
| **Docente (DO)** | Gestiona clases, guías, califica y comenta entregas. |
| **Estudiante (ES)** | Consume contenido, entrega respuestas y juega. |

## Técnico

| Término | Definición |
|---------|------------|
| **SPA** | Single Page Application; app web que carga una vez y navega sin recargar. |
| **API REST** | Interfaz HTTP orientada a recursos para comunicar front y back. |
| **NestJS** | Framework de Node.js para el backend, modular y basado en TypeScript. |
| **MariaDB** | Base de datos relacional (fork de MySQL). |
| **ORM** | Object-Relational Mapper; traduce entre objetos del código y tablas. |
| **DTO** | Data Transfer Object; define y valida la forma de los datos de entrada/salida. |
| **Entity** | Clase que mapea a una tabla de la base de datos. |
| **Guard** | Componente de NestJS que autoriza/deniega el acceso a un endpoint. |
| **JWT** | JSON Web Token; token firmado que transporta la sesión y el rol. |
| **OAuth 2.0** | Protocolo de autorización; aquí, login con Google. |
| **Service Account** | Identidad de Google ("robot") que la app usa para acceder a Drive. |
| **RBAC** | Role-Based Access Control; permisos basados en roles. |
| **Borrado lógico** (soft delete) | Marcar como eliminado (`deleted_at`) sin borrar físicamente. |
| **Migración** | Cambio versionado del esquema de la base de datos. |
| **Seed** | Datos iniciales insertados al desplegar (roles, superadmin, settings). |
| **Coolify** | Plataforma de despliegue (PaaS) sobre Docker en el servidor Ubuntu. |
| **Volumen** | Almacenamiento persistente de Docker (sobrevive a redeploys). |
| **ADR** | Architecture Decision Record; registro de una decisión de arquitectura. |
| **CDN** | Content Delivery Network; red para servir archivos rápido y global. |
| **PWA** | Progressive Web App; web instalable con capacidades tipo app. |
| **Backoff exponencial** | Estrategia de reintentos con esperas crecientes. |
