# 11 · Detalle de los módulos funcionales

Este documento describe cada módulo a nivel funcional, enlazando con su modelo de
datos ([`06`](06-MODELO-DE-DATOS.md)), API ([`07`](07-API-REST.md)) y flujos.

---

## Módulo 1 — Guías

### Qué hace
Organiza guías educativas (archivos en Google Drive) en categorías dinámicas y
gestiona el ciclo completo de entrega: descarga → respuesta → calificación.

### Funcionalidades
- **Categorías de guías** dinámicas (crear/editar/eliminar/ordenar/activar).
- Asociar una **carpeta de Drive (A)** por categoría/clase; lectura automática
  de archivos (PDF u otros).
- **Sincronización** de guías desde Drive (ver [`09`](09-GOOGLE-DRIVE.md)).
- El estudiante **descarga**, resuelve y **sube su respuesta**, que va a la
  **carpeta B** de Drive.
- **Calificación** (nota + nota máxima) y **comentarios** por estudiante y por
  entrega; soporte de **reenvíos** (intentos).

### Reglas de negocio clave
- Un estudiante solo ve guías de **su docente** (vía clase asignada).
- Un docente solo califica entregas de **sus** estudiantes.
- Las guías inactivas no se muestran a estudiantes, pero conservan historial.

### Entidades: `categories(type=guide)`, `guides`, `submissions`, `grades`,
`submission_comments`, `classes`, `class_students`.

```mermaid
flowchart LR
    Cat["Categoría (Drive A/B)"] --> Guide["Guía (archivo Drive)"]
    Guide --> Sub["Entrega del estudiante"]
    Sub --> Grade["Calificación"]
    Sub --> Com["Comentarios"]
```

---

## Módulo 2 — Diccionario

### Qué hace
Diccionario bilingüe Español↔Emberá, organizado en categorías dinámicas, con
imagen y audios por palabra. Archivos **alojados en el servidor** (no Drive).

### Funcionalidades
- **Categorías** dinámicas (Animales, Colores, Números, etc.; crear/editar/
  eliminar/ordenar/activar).
- **Palabras** con: texto ES, texto Emberá, imagen, audio ES, audio Emberá.
- CRUD completo + **mover palabra entre categorías** + reordenar.
- Cambiar imagen/audios de forma independiente.

### Reglas de negocio clave
- Imagen y audios se suben a `/uploads` y se registran en `media_assets`.
- "Mover entre categorías" = cambiar `category_id` (operación barata).
- Borrado lógico: una palabra desactivada deja de mostrarse pero no se pierde.

### Entidades: `categories(type=dictionary)`, `words`, `media_assets`.

```mermaid
flowchart LR
    DCat["Categoría diccionario"] --> Word["Palabra (ES/Emberá)"]
    Word --> Img["Imagen (servidor)"]
    Word --> AudioES["Audio ES (servidor)"]
    Word --> AudioEMB["Audio Emberá (servidor)"]
```

---

## Módulo 3 — Multimedia

### A) Material educativo

#### Qué hace
Contenidos como leyendas y territorios, bilingües, con imagen y audios.

#### Funcionalidades
- CRUD de contenidos: **título, imagen, texto ES, texto Emberá, audio ES, audio
  Emberá**.
- Opcionalmente agrupados por categoría (`type=multimedia`).
- Archivos en el **servidor** (`media_assets`).

#### Entidades: `media_contents`, `media_assets`, `categories(type=multimedia)`.

### B) Juegos educativos

#### Qué hace
Actividades didácticas con puntaje (no videojuegos). Ejemplos iniciales:
"Significado de Palabras", "Significado de Sonidos", "Rompecabezas".

#### Objetivo de diseño: **arquitectura flexible**
La lógica concreta de cada juego se diseñará **más adelante**. Por ahora, el
sistema debe permitir **agregar juegos nuevos sin cambiar el esquema ni el
backend**:

- Tabla `games` con `code`, `name`, `config` (JSON) y `is_active`.
- Tabla `game_scores` para puntajes por estudiante (con `details` JSON).
- En el frontend, un **registro de juegos** (`GameRegistry`) y un contenedor
  (`GameContainer`) que cargan dinámicamente el componente del juego según su
  `code`. Añadir un juego = registrar un componente + crear la fila en `games`.

```mermaid
flowchart TB
    Reg["GameRegistry (frontend)"] --> WM["word-meaning"]
    Reg --> SM["sound-meaning"]
    Reg --> PZ["puzzle"]
    Reg --> NEW["...nuevos juegos"]
    Cont["GameContainer"] -->|carga por code| Reg
    Cont -->|al terminar| Score["POST /games/:id/scores"]
```

#### Reglas
- El `config` (JSON) define parámetros del juego (p. ej. de qué categoría del
  diccionario tomar palabras/sonidos). Esto reutiliza el contenido ya existente.
- El puntaje se registra al terminar una sesión; hay ranking/leaderboard.

#### Entidades: `games`, `game_scores` (y referencia a contenido de
diccionario/multimedia vía `config`).

---

## Módulo 4 — Información

### Qué hace
Sección informativa con: **Manual de Usuario (ES)**, **Manual de Usuario
(Emberá)**, **Derechos** y **Créditos**. Configurable desde el panel.

### Funcionalidades
- Manuales como **PDF** (subidos al servidor; ver decisión D-3 en
  [`03`](03-STACK-Y-DECISIONES.md)).
- Derechos y créditos como **texto enriquecido** (o lista).
- Todo editable desde el panel; nada hardcodeado.

### Entidades: `info_items`, `media_assets` (para los PDFs).

```mermaid
flowchart LR
    Info["info_items"] --> M1["Manual ES (PDF)"]
    Info --> M2["Manual Emberá (PDF)"]
    Info --> R["Derechos (texto)"]
    Info --> C["Créditos (texto/lista)"]
```

---

## Mapa módulo → entidades → endpoints

| Módulo | Entidades principales | Endpoints base |
|--------|------------------------|----------------|
| Guías | categories, guides, submissions, grades, submission_comments, classes | `/categories`, `/guides`, `/submissions`, `/classes` |
| Diccionario | categories, words, media_assets | `/dictionary` |
| Multimedia A | media_contents, media_assets | `/multimedia/contents` |
| Multimedia B (Juegos) | games, game_scores | `/games` |
| Información | info_items, media_assets | `/info` |
| Transversal | users, roles, settings, audit_logs | `/users`, `/settings`, `/audit`, `/auth` |
