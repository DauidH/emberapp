# 12 · Escalabilidad y mejoras propuestas

Mejoras que harían la plataforma más escalable, robusta y mantenible. Se marcan
por horizonte temporal sugerido. **Ninguna es obligatoria para el MVP**, pero
documentarlas ahora evita rediseños costosos después.

> Leyenda de esfuerzo/impacto: 🟢 bajo · 🟡 medio · 🔴 alto.

---

## 1. Rendimiento y experiencia

| Mejora | Beneficio | Esfuerzo |
|--------|-----------|----------|
| **Caché de listados** (TanStack Query en front + caché HTTP) | Menos llamadas, UI más rápida | 🟢 |
| **Caché de listado de Drive** (Redis o memoria con TTL) | Evita golpear la API de Drive en cada vista | 🟡 |
| **CDN para `/uploads`** (imágenes/audios) | Carga rápida global, descarga al servidor | 🟡 |
| **Procesamiento de imágenes** (`sharp`: thumbnails, WebP) | Menos peso, carga más rápida | 🟢 |
| **Lazy loading + code splitting por feature** (ya previsto) | Bundle inicial pequeño | 🟢 |
| **Compresión de audio** al subir | Ahorro de almacenamiento/ancho de banda | 🟡 |

## 2. Integración con Google Drive

| Mejora | Beneficio | Esfuerzo |
|--------|-----------|----------|
| **Webhooks de Drive** (`files.watch`) | Sincronización automática al cambiar la carpeta | 🔴 |
| **Sincronización programada (cron)** | Mantiene guías al día sin acción manual | 🟢 |
| **Cola de subidas** (BullMQ + Redis) para respuestas | Resiliencia ante fallos/cuotas de Drive | 🟡 |
| **Reintentos con backoff exponencial** | Tolerancia a errores transitorios de la API | 🟢 |

## 3. Arquitectura y datos

| Mejora | Beneficio | Esfuerzo |
|--------|-----------|----------|
| **Tipos compartidos back↔front** (si TS) | Contratos consistentes, menos bugs | 🟢 |
| **Migraciones versionadas** desde el día 1 | Evolución segura del esquema | 🟢 |
| **Réplica de lectura de MariaDB** | Escala lecturas (listados de contenido) | 🔴 |
| **Búsqueda full-text** (índices FULLTEXT o Meilisearch) | Buscar palabras/guías rápido | 🟡 |
| **Permisos granulares (RBAC con `permissions`)** | Control fino sin tocar código | 🟡 |
| **Versionado de contenido** (historial de cambios) | Auditoría y "deshacer" | 🟡 |

## 4. Operación, observabilidad y calidad

| Mejora | Beneficio | Esfuerzo |
|--------|-----------|----------|
| **Logging estructurado** (pino) + correlación de peticiones | Diagnóstico rápido | 🟢 |
| **Monitoreo de errores** (Sentry) | Detección proactiva de fallos | 🟢 |
| **Métricas/health checks** (`/health`) | Coolify reinicia si algo falla | 🟢 |
| **CI/CD** (lint + tests + build en cada push) | Calidad y despliegues seguros | 🟡 |
| **Tests automatizados** (unit + e2e críticos) | Confianza al evolucionar | 🟡 |
| **Backups automáticos** (BD + `/uploads`) verificados | Recuperación ante desastres | 🟢 |

## 5. Producto y futuro

| Mejora | Beneficio | Esfuerzo |
|--------|-----------|----------|
| **PWA** (instalable, offline parcial) | Experiencia tipo app móvil | 🟡 |
| **Modo offline del diccionario** (cache local) | Uso en zonas con baja conectividad | 🔴 |
| **Notificaciones** (entrega calificada, nueva guía) | Engagement | 🟡 |
| **Analítica de aprendizaje** (progreso por estudiante) | Valor pedagógico | 🟡 |
| **Más roles** (coordinador, revisor) | Crecimiento institucional | 🟢 |
| **Exportar reportes** (PDF/Excel de notas) | Útil para docentes | 🟡 |

---

## 6. Decisiones que protegen la escalabilidad desde ahora

Estas ya están incorporadas en el diseño actual (no requieren trabajo extra):

1. **Frontend y backend desacoplados** → permiten escalar/replicar por separado
   y añadir nuevos clientes (móvil/PWA).
2. **Almacenamiento abstraído** (`StorageService`/`DriveService`) → cambiar de
   proveedor sin reescribir el dominio (ej. mover a S3 en el futuro).
3. **Categorías genéricas con `type`** → añadir tipos de contenido sin nuevas
   tablas.
4. **Juegos dirigidos por datos** (`games.config` + `GameRegistry`) → nuevos
   juegos sin migraciones.
5. **Settings dinámicos** (`settings` clave-valor) → cambiar comportamiento sin
   desplegar.
6. **API versionada** (`/api/v1`) → evolucionar sin romper clientes.
7. **Borrado lógico + auditoría** → trazabilidad e integridad histórica.

---

## 7. Recomendación de priorización

Para el MVP, incorporar solo lo de bajo esfuerzo y alto impacto: caché de
listados, migraciones versionadas, logging + health checks, backups, sync
programada y reintentos en Drive. El resto se planifica en fases posteriores
según crecimiento real (ver [`14-PLAN-DE-FASES.md`](14-PLAN-DE-FASES.md)).
