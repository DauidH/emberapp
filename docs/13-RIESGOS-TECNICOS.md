# 13 · Riesgos técnicos y mitigaciones

Identificación honesta de riesgos del proyecto, su impacto y cómo mitigarlos.
Mantener esta lista viva: actualizar conforme avancemos.

> Severidad: 🔴 alta · 🟡 media · 🟢 baja. Probabilidad: P-alta/P-media/P-baja.

---

## 1. Dependencia de Google Drive

| Riesgo | Sev. | Detalle | Mitigación |
|--------|------|---------|------------|
| **Cuotas y rate limits de la API** | 🔴 P-media | Drive limita peticiones; sincronizaciones masivas pueden fallar | Caché de listados, sync programada/incremental, reintentos con backoff, cola de subidas |
| **Carpeta no compartida / permisos** | 🟡 P-alta | El docente olvida compartir con la Service Account | Paso de **validación** en el panel antes de guardar; mensajes claros |
| **Cambios o caída del servicio Drive** | 🟡 P-baja | Indisponibilidad temporal | Reintentos, encolado de entregas, estado visible en panel |
| **Gestión de credenciales** | 🔴 P-baja | Filtrar la clave de la Service Account = acceso a archivos | Secret en variables de entorno (Coolify), scope mínimo, rotación |
| **Archivos borrados/movidos en Drive** | 🟡 P-media | Rompe referencias de guías/entregas | `is_active=0` en vez de borrar; `drive_file_id` estable; sync detecta ausencias |

## 2. Autenticación y seguridad

| Riesgo | Sev. | Detalle | Mitigación |
|--------|------|---------|------------|
| **Robo de tokens (XSS)** | 🔴 P-media | Tokens en localStorage vulnerables | Refresh en cookie httpOnly+SameSite, access en memoria, CSP, sanitización |
| **Escalada de privilegios** | 🔴 P-baja | Usuario intenta acceder a recursos de otros | Autorización en backend (RolesGuard + ResourceOwnerGuard), nunca confiar en el front |
| **Exposición del Superadmin** | 🟡 P-baja | Que el Admin lo descubra | Filtros server-side, no enlazar su login, auditoría |
| **Fuerza bruta en login de emergencia** | 🟡 P-media | Ataque al `/auth/admin/login` | Rate limiting, hashing fuerte (argon2), opción de desactivar en prod |
| **CSRF** | 🟡 P-baja | Si se usan cookies | Tokens SameSite + protección CSRF donde aplique |

## 3. Almacenamiento de archivos en servidor

| Riesgo | Sev. | Detalle | Mitigación |
|--------|------|---------|------------|
| **Pérdida de `/uploads`** | 🔴 P-media | Redeploy sin volumen = pérdida de imágenes/audios | **Volumen persistente** + backups verificados |
| **Crecimiento de disco** | 🟡 P-media | Audios/imágenes llenan el disco | Monitoreo de espacio, compresión, límites de tamaño, limpieza de assets huérfanos |
| **Subida de archivos maliciosos** | 🟡 P-media | Ejecutables disfrazados | Lista blanca de MIME, validar contenido, no servir como ejecutable, antivirus opcional |
| **Acceso no autorizado a media privada** | 🟡 P-baja | URLs adivinables | Servir vía backend con permisos o URLs firmadas si el contenido es privado |

## 4. Base de datos

| Riesgo | Sev. | Detalle | Mitigación |
|--------|------|---------|------------|
| **Pérdida de datos** | 🔴 P-baja | Fallo de disco/contenedor | Backups automáticos + volumen persistente + prueba de restauración |
| **Migraciones rotas en prod** | 🟡 P-media | Cambio de esquema con datos | Migraciones versionadas, probadas en staging, reversibles |
| **Consultas lentas al crecer** | 🟡 P-media | Listados grandes sin índice | Índices definidos (doc 06), paginación obligatoria |
| **Integridad referencial** | 🟢 P-baja | Borrados que rompen relaciones | FKs con `ON DELETE` pensado + borrado lógico |

## 5. Despliegue (Coolify / Docker)

| Riesgo | Sev. | Detalle | Mitigación |
|--------|------|---------|------------|
| **Config de entorno mal gestionada** | 🟡 P-media | Secrets en repo o mal seteados | `.env.example` documentado, secrets solo en Coolify, validación al boot |
| **Sin estrategia de rollback** | 🟡 P-baja | Deploy malo deja la app caída | Imágenes versionadas, health checks, rollback en Coolify |
| **Recursos del VPS insuficientes** | 🟡 P-media | CPU/RAM limitada | Dimensionar, monitoreo, límites por contenedor |
| **CORS / dominios mal configurados** | 🟢 P-media | Frontend no puede llamar a la API | CORS explícito por entorno, documentado |

## 6. Proyecto y proceso

| Riesgo | Sev. | Detalle | Mitigación |
|--------|------|---------|------------|
| **Ambigüedad de decisiones abiertas** | 🟡 P-alta | TS vs JS, credencial Drive, etc. sin definir | Lista de decisiones en doc 03; **validar antes de Fase 1** |
| **Alcance creciente (scope creep)** | 🟡 P-media | Juegos/funciones que crecen sin control | Alcance explícito (doc 01), arquitectura flexible, fases |
| **Lógica de juegos no definida** | 🟢 P-alta | Se diseñará después | Arquitectura `games.config` + `GameRegistry` ya prevista |
| **Conocimiento concentrado** | 🟡 P-media | Solo una persona entiende el sistema | **Esta documentación** + CHANGELOG + comentarios del "porqué" |

---

## 7. Plan de respaldo y recuperación (resumen)

```mermaid
flowchart LR
    DB[("MariaDB")] -->|dump diario| BK["Backups cifrados<br/>(retención 7/30 días)"]
    UP[("/uploads")] -->|copia| BK
    BK -->|prueba periódica| RES["Restauración verificada"]
```

- **MariaDB:** `mysqldump` programado (diario), retención escalonada.
- **`/uploads`:** copia incremental del volumen.
- **Drive:** los archivos viven en Drive (resiliencia propia de Google); se
  respalda la **referencia** (BD) y la convención de nombres permite reconstruir.
- **Prueba de restauración** periódica: un backup no probado no es un backup.

---

## 8. Top 5 riesgos a vigilar primero

1. 🔴 Pérdida de `/uploads` o BD por falta de volúmenes/backups → **configurar
   antes de subir contenido real**.
2. 🔴 Cuotas/errores de Drive en sincronización y subidas → caché + reintentos +
   cola.
3. 🔴 Seguridad de tokens y autorización → guards backend + manejo correcto de
   cookies.
4. 🟡 Decisiones abiertas sin validar (TS/JS, credencial Drive) → resolver ya.
5. 🟡 Gestión de secrets en despliegue → checklist de entorno documentado.
