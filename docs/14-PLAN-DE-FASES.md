# 14 · Plan de desarrollo por fases

Desarrollo **incremental, módulo por módulo**, como pediste. Cada fase entrega
algo funcional y probado antes de pasar a la siguiente. Las fases asumen que las
**decisiones abiertas** (doc 03) ya fueron validadas.

> Las estimaciones son orientativas y se ajustarán al ritmo real. Lo importante
> es el **orden** y los **criterios de aceptación** de cada fase.

```mermaid
flowchart LR
    F0["Fase 0<br/>Arquitectura"] --> F1["Fase 1<br/>Cimientos"]
    F1 --> F2["Fase 2<br/>Diccionario"]
    F2 --> F3["Fase 3<br/>Guías + Drive"]
    F3 --> F4["Fase 4<br/>Multimedia"]
    F4 --> F5["Fase 5<br/>Juegos"]
    F5 --> F6["Fase 6<br/>Información"]
    F6 --> F7["Fase 7<br/>Hardening + Deploy"]
```

---

## Fase 0 — Arquitectura y documentación 🟡 (actual)
**Objetivo:** definir y **validar** toda la arquitectura (estos documentos).
- Entregables: documentación completa (docs/00–15).
- **Criterio de salida:** el cliente valida la arquitectura y resuelve las
  decisiones abiertas (doc 03 §2).

## Fase 1 — Cimientos (infra, auth, usuarios)
**Objetivo:** base técnica sobre la que se montan todos los módulos.
- Scaffolding de `frontend/` (Vite + React + Router + Tailwind) y `backend/`
  (NestJS) + `deploy/` (docker-compose).
- Conexión a MariaDB + ORM + **migraciones** iniciales (roles, users, settings,
  audit, refresh_tokens).
- **Google OAuth + JWT** (login, refresh, logout, `/auth/me`).
- Roles y guards (RolesGuard, ResourceOwnerGuard) + seed de roles y Superadmin.
- Layout base del frontend + rutas protegidas por rol + cliente HTTP.
- Health check, logging, manejo uniforme de errores, Swagger.
- CI básico (lint + build) y despliegue inicial en Coolify (staging).
- **Criterio de salida:** un usuario inicia sesión con Google, obtiene su rol y
  ve un layout protegido; el panel responde según rol.

## Fase 2 — Módulo Diccionario
**Objetivo:** primer módulo de contenido completo (incluye subida de archivos al
servidor; es el flujo más sencillo y valida `StorageService`).
- Categorías (CRUD, ordenar, activar) — reutilizable por otros módulos.
- Palabras (CRUD, mover de categoría, imagen + audios).
- `StorageService` + `media_assets` + procesamiento de imágenes.
- Panel: `DataTable` + `CrudForm` + `FileUpload` + `AudioPlayer/Recorder`.
- Vista de usuario del diccionario (navegar categorías y palabras, reproducir
  audios).
- **Criterio de salida:** un admin crea categorías y palabras con multimedia; un
  estudiante las consulta y escucha.

## Fase 3 — Módulo Guías + Google Drive
**Objetivo:** el módulo más complejo (integración externa + flujo educativo).
- `DriveService` (Service Account) + validación de carpetas.
- Sincronización de guías (carpeta A → `guides`).
- Clases + asignación de estudiantes (docente).
- Entregas de estudiantes (subida a carpeta B) + `submissions`.
- Calificaciones (`grades`) y comentarios (`submission_comments`).
- Vistas: docente (sus clases/entregas/calificar) y estudiante (guías/entregar/
  ver notas).
- **Criterio de salida:** flujo completo A→entrega→B→calificación→comentario
  funcionando, con permisos correctos.

## Fase 4 — Módulo Multimedia (material educativo)
**Objetivo:** contenidos bilingües con imagen y audios.
- `media_contents` (CRUD) reutilizando `StorageService` y patrones del panel.
- Vista de usuario (lector bilingüe + audios).
- **Criterio de salida:** admin gestiona leyendas/territorios; usuario los
  consume.

## Fase 5 — Juegos educativos (arquitectura flexible)
**Objetivo:** dejar lista la base para juegos y, si hay tiempo, 1–2 juegos.
- `games` + `game_scores` + endpoints de puntaje y leaderboard.
- `GameRegistry` + `GameContainer` (frontend) para cargar juegos por `code`.
- Implementar inicialmente el más simple (p. ej. "Significado de Palabras")
  como prueba del framework.
- **Criterio de salida:** se puede registrar un juego nuevo sin tocar el esquema;
  el primer juego guarda puntajes y muestra ranking.

> La **lógica específica** de cada juego se diseña en sub-iteraciones, según el
> alcance acordado (doc 11 §Juegos).

## Fase 6 — Módulo Información
**Objetivo:** manuales y textos legales/créditos.
- `info_items` (manuales PDF + derechos + créditos) y su gestión.
- Visor de PDF + páginas de derechos/créditos.
- **Criterio de salida:** admin sube manuales y edita derechos/créditos; usuario
  los visualiza.

## Fase 7 — Hardening, QA y despliegue productivo
**Objetivo:** calidad, seguridad y operación.
- Pruebas (unitarias en lógica crítica + e2e de flujos clave).
- Seguridad: rate limiting, headers (Helmet), revisión de permisos, validación.
- Observabilidad: logs estructurados, métricas, monitoreo de errores.
- Backups automáticos (BD + `/uploads`) y prueba de restauración.
- Optimización (caché, imágenes, code splitting) y accesibilidad.
- Despliegue **productivo** en Coolify + dominio + TLS + variables de entorno.
- **Criterio de salida:** plataforma estable, segura y monitoreada en producción.

---

## Convenciones de trabajo entre fases

- **Cada módulo** sigue el mismo ciclo: modelo → migración → backend (service +
  controller + DTOs) → endpoints → frontend (servicios → componentes → páginas)
  → panel → pruebas → documentación.
- **Documentar al cerrar cada fase:** actualizar el documento del módulo y el
  [`CHANGELOG.md`](CHANGELOG.md) con qué se hizo y por qué.
- **Nada se da por terminado** sin: criterios de aceptación cumplidos, sin
  errores de lint, y documentación al día.
- **Validación contigo** al final de cada fase antes de avanzar.

---

## Dependencias entre fases

```mermaid
flowchart TB
    F1["Fase 1: Auth + Users + Infra"] --> F2["Fase 2: Diccionario"]
    F1 --> F3["Fase 3: Guías + Drive"]
    F2 -. reutiliza Categorías/Storage .-> F3
    F2 -. reutiliza Storage .-> F4["Fase 4: Multimedia"]
    F4 -. provee contenido .-> F5["Fase 5: Juegos"]
    F2 -. provee contenido .-> F5
    F1 --> F6["Fase 6: Información"]
    F1 --> F7["Fase 7: Hardening"]
```

> Categorías y `StorageService` (Fase 2) son cimientos reutilizados por Guías,
> Multimedia y Juegos: por eso el Diccionario va primero (valida esos pilares con
> el flujo más simple).
