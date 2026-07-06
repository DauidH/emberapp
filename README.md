# EmberApp

> Plataforma web para el aprendizaje del idioma **Emberá**.

EmberApp es la reconstrucción desde cero, como aplicación web moderna, de una
antigua app Android educativa. El objetivo **no** es portar el código Android,
sino construir una plataforma profesional, escalable y 100% dinámica donde todo
el contenido se administra desde un panel y se almacena en base de datos,
servidor y Google Drive.

---

## Ejecución del proyecto

### 1. Instalar dependencias

**Backend**

```bash
cd backend
npm install
```

**Frontend**

```bash
cd ../frontend
npm install
```

### 2. Levantar los servicios con Docker

```bash
cd ../deploy
docker compose up -d
```

### 3. Configurar las variables de entorno

Crear un archivo `.env` tanto en la carpeta `backend` como en `frontend` con las variables de entorno correspondientes.

### 4. Ejecutar el backend

```bash
cd ../backend
npm run start:dev
```

### 5. Ejecutar el frontend

```bash
cd ../frontend
npm run dev
```

---

## Estado del proyecto

| Fase | Estado |
|------|--------|
| Fase 0 — Arquitectura y documentación | 🟢 Completada |
| Fase 1 — Cimientos (auth, usuarios, infra) | 🟢 Completada |
| Fase 2 — Módulo Diccionario | 🟢 Completada |
| Fase 3 — Guías + Google Drive | 🟢 Completada | 2026-06-27 | Clases, sync Drive, entregas |
| Fase 4 — Módulo Multimedia | 🟢 Completada |
| Fase 5 — Juegos educativos | 🟢 Completada |
| Fase 6 — Módulo Información | ⚪ No iniciada |
| Fase 7 — Hardening, despliegue, QA | ⚪ No iniciada |

> El detalle completo de fases está en [`docs/14-PLAN-DE-FASES.md`](docs/14-PLAN-DE-FASES.md).

---

## Stack tecnológico (resumen)

- **Frontend:** React + React Router + TailwindCSS
- **Backend:** NestJS (API REST)
- **Base de datos:** MariaDB
- **Archivos pesados (guías/respuestas):** Google Drive API
- **Archivos de app (imágenes/audios diccionario y multimedia):** servidor propio
- **Autenticación:** Google OAuth 2.0 (+ sesión propia con JWT)
- **Infraestructura:** Ubuntu + Coolify (Docker)

> Detalle y justificación de cada elección en
> [`docs/03-STACK-Y-DECISIONES.md`](docs/03-STACK-Y-DECISIONES.md).

---

## Módulos funcionales

1. **Guías** — Categorías dinámicas + guías (PDF) en Google Drive + entrega de
   respuestas + calificaciones y comentarios por estudiante.
2. **Diccionario** — Categorías y palabras (Español/Emberá + imagen + audios)
   alojadas en el servidor.
3. **Multimedia** — Material educativo (leyendas, etc.) + juegos didácticos con
   puntajes.
4. **Información** — Manuales (PDF), derechos y créditos.

> Detalle funcional en [`docs/11-MODULOS-FUNCIONALES.md`](docs/11-MODULOS-FUNCIONALES.md).

---

## Documentación

Toda la documentación vive en la carpeta [`docs/`](docs/). El punto de entrada y
mapa de navegación es:

➡️ **[`docs/00-INDICE.md`](docs/00-INDICE.md)**

La **bitácora de decisiones** (historial de todo lo acordado) está en
[`docs/CHANGELOG.md`](docs/CHANGELOG.md).

---

## ⚠️ Estado actual

- **Fase 0** completada: arquitectura validada y documentada en `docs/`.
- **Fase 1** completada: backend y frontend con auth, usuarios y estructura base.
- **Fase 2** completada: módulo Diccionario (categorías, palabras, archivos, panel admin).
- **Fase 3** completada: módulo Guías (clases, Google Drive, entregas y calificaciones).
- **Fase 4** completada: módulo Multimedia (leyendas, territorios, lector bilingüe).
- **Fase 5** completada: juegos educativos (framework flexible + juego word-meaning).
- Para arrancar en local, ver [`backend/README.md`](backend/README.md) y
  [`frontend/README.md`](frontend/README.md).

Las **decisiones técnicas** (TypeScript, Prisma, Service Account, etc.) están
confirmadas en [`docs/03-STACK-Y-DECISIONES.md`](docs/03-STACK-Y-DECISIONES.md).
