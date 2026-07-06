# 00 · Índice maestro de documentación

Este documento es el **mapa de navegación** de toda la documentación de EmberApp.
Cada archivo es autocontenido pero está enlazado con los demás. Léelos en orden
si es tu primer contacto con el proyecto.

---

## Cómo está organizada la documentación

```
docs/
├── 00-INDICE.md                  ← estás aquí
├── 01-VISION-Y-ALCANCE.md        Qué es EmberApp, para quién y qué hace
├── 02-ARQUITECTURA.md            Vista de alto nivel del sistema + diagramas
├── 03-STACK-Y-DECISIONES.md      Tecnologías elegidas y por qué (ADR)
├── 04-ESTRUCTURA-FRONTEND.md     Árbol de carpetas React + convenciones
├── 05-ESTRUCTURA-BACKEND.md      Árbol de carpetas NestJS + convenciones
├── 06-MODELO-DE-DATOS.md         ERD, tablas, columnas y relaciones
├── 07-API-REST.md                Catálogo de endpoints REST
├── 08-AUTENTICACION-Y-ROLES.md   Google OAuth, JWT, roles y permisos
├── 09-GOOGLE-DRIVE.md            Flujo de guías y respuestas en Drive
├── 10-PANEL-ADMIN.md             Diseño funcional del panel administrativo
├── 11-MODULOS-FUNCIONALES.md     Detalle de los 4 módulos
├── 12-ESCALABILIDAD-Y-MEJORAS.md Mejoras propuestas para escalar
├── 13-RIESGOS-TECNICOS.md        Riesgos y mitigaciones
├── 14-PLAN-DE-FASES.md           Hoja de ruta dividida por fases
├── 15-GLOSARIO.md                Términos del dominio y técnicos
└── CHANGELOG.md                  Bitácora histórica de decisiones
```

---

## Índice por entregable solicitado

El cliente pidió 13 entregables. Aquí está dónde encontrar cada uno:

| # | Entregable solicitado | Documento |
|---|------------------------|-----------|
| 1 | Arquitectura completa del sistema | [`02-ARQUITECTURA.md`](02-ARQUITECTURA.md) |
| 2 | Estructura de carpetas Frontend | [`04-ESTRUCTURA-FRONTEND.md`](04-ESTRUCTURA-FRONTEND.md) |
| 3 | Estructura de carpetas Backend | [`05-ESTRUCTURA-BACKEND.md`](05-ESTRUCTURA-BACKEND.md) |
| 4 | Modelo entidad-relación | [`06-MODELO-DE-DATOS.md`](06-MODELO-DE-DATOS.md) |
| 5 | Todas las tablas necesarias | [`06-MODELO-DE-DATOS.md`](06-MODELO-DE-DATOS.md) |
| 6 | Relaciones entre tablas | [`06-MODELO-DE-DATOS.md`](06-MODELO-DE-DATOS.md) |
| 7 | APIs necesarias | [`07-API-REST.md`](07-API-REST.md) |
| 8 | Flujo completo de autenticación | [`08-AUTENTICACION-Y-ROLES.md`](08-AUTENTICACION-Y-ROLES.md) |
| 9 | Flujo de Google Drive | [`09-GOOGLE-DRIVE.md`](09-GOOGLE-DRIVE.md) |
| 10 | Diseño del panel administrativo | [`10-PANEL-ADMIN.md`](10-PANEL-ADMIN.md) |
| 11 | Posibles mejoras de escalabilidad | [`12-ESCALABILIDAD-Y-MEJORAS.md`](12-ESCALABILIDAD-Y-MEJORAS.md) |
| 12 | Riesgos técnicos | [`13-RIESGOS-TECNICOS.md`](13-RIESGOS-TECNICOS.md) |
| 13 | Plan de desarrollo por fases | [`14-PLAN-DE-FASES.md`](14-PLAN-DE-FASES.md) |

---

## Convenciones de la documentación

- **Idioma:** español. Los identificadores de código (tablas, endpoints,
  carpetas) van en inglés para mantener consistencia técnica internacional.
- **Diagramas:** se usa [Mermaid](https://mermaid.js.org/). GitHub, VS Code (con
  extensión) y Cursor lo renderizan nativamente. Si no se ve el diagrama, se
  muestra como bloque de código de texto igualmente legible.
- **Decisiones (ADR):** cada decisión técnica importante se documenta con
  formato *Architecture Decision Record* en [`03-STACK-Y-DECISIONES.md`](03-STACK-Y-DECISIONES.md).
- **Estados:** 🟢 hecho · 🟡 en curso · ⚪ pendiente · 🔴 bloqueado.
- **Versionado del documento:** cada cambio relevante se anota en
  [`CHANGELOG.md`](CHANGELOG.md) con fecha y motivo.

---

## Principios rectores del proyecto

1. **Todo es dinámico.** Cero contenido hardcodeado. Todo proviene de base de
   datos, servidor o Google Drive.
2. **Separación de responsabilidades.** Frontend presenta, Backend manda,
   MariaDB persiste, Drive aloja archivos pesados.
3. **Modular y escalable.** Cada módulo (Guías, Diccionario, Multimedia,
   Información) es independiente y se puede extender sin tocar a los demás.
4. **Cada decisión está justificada.** Si algo está en el código, hay un "por
   qué" documentado.
5. **Seguridad por defecto.** Roles, permisos y validación en el backend; el
   frontend nunca es la fuente de verdad de la autorización.
