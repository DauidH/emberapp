# 08 · Autenticación, autorización y roles

## 1. Estrategia general

- **Autenticación (¿quién eres?):** delegada a **Google OAuth 2.0**. Google
  verifica la identidad del usuario.
- **Autorización (¿qué puedes hacer?):** **propia** de EmberApp, basada en el
  **rol** que el usuario tiene en nuestra base de datos.
- **Sesión:** EmberApp emite su propio **JWT** (access token corto + refresh
  token largo). Así no dependemos de la sesión de Google en cada request y
  podemos incluir el rol interno.

```mermaid
flowchart LR
    Google["Google OAuth<br/>(autenticación)"] --> EmberApp
    EmberApp["EmberApp<br/>(autorización por rol + JWT)"] --> Recursos["Recursos protegidos"]
```

---

## 2. Flujo completo de login con Google

```mermaid
sequenceDiagram
    participant U as Usuario
    participant FE as Frontend (React)
    participant BE as Backend (NestJS)
    participant G as Google OAuth
    participant DB as MariaDB

    U->>FE: Clic "Iniciar sesión con Google"
    FE->>BE: GET /api/v1/auth/google
    BE->>G: Redirige a consentimiento OAuth
    U->>G: Acepta y autentica
    G->>BE: GET /auth/google/callback?code=...
    BE->>G: Intercambia code por tokens + perfil
    G-->>BE: { sub, email, name, picture }
    BE->>DB: Busca usuario por google_id/email
    alt Usuario existe y activo
        DB-->>BE: usuario + rol
    else No existe
        BE->>DB: Crea usuario con rol por defecto (student)
    end
    BE->>BE: Genera access JWT (15 min) + refresh token (7 días)
    BE->>DB: Guarda hash del refresh token
    BE-->>FE: Redirige con tokens (cookie httpOnly o fragmento seguro)
    FE->>FE: Guarda sesión, redirige según rol
```

### Decisiones del flujo
- **Rol por defecto al auto-registrarse:** `student`. El Admin luego puede
  promover a docente. *(Alternativa a validar: registro cerrado, solo el Admin
  crea usuarios. Ver decisión D-5 en doc 03.)*
- **Almacenamiento del token en el cliente:** recomendado **cookie httpOnly +
  SameSite** para el refresh token (mitiga XSS) y access token en memoria. A
  validar según necesidades de despliegue.
- **Refresh token rotativo:** cada refresh emite uno nuevo y revoca el anterior
  (`refresh_tokens.revoked_at`).

---

## 3. Renovación y cierre de sesión

```mermaid
sequenceDiagram
    participant FE as Frontend
    participant BE as Backend
    FE->>BE: POST /auth/refresh (refresh token)
    BE->>BE: Verifica hash + expiración + no revocado
    BE-->>FE: Nuevo access token (+ nuevo refresh, rota)
    Note over FE,BE: Si el refresh es inválido → 401 → re-login
    FE->>BE: POST /auth/logout
    BE->>BE: Revoca refresh token (revoked_at = now)
```

---

## 4. El Superadministrador (rol oculto)

Requisito: el Superadmin es el **dueño absoluto**, está **por encima del Admin**
y **nadie sabe que existe** (no se muestra en ninguna interfaz).

Reglas de diseño:
1. **No aparece en listados** de `/users` ni en el panel, ni siquiera para el
   Admin. Las consultas excluyen explícitamente `role = superadmin`.
2. **No se puede crear desde la UI.** Se siembra (seed) en el primer despliegue
   a partir de variables de entorno (`SUPERADMIN_EMAIL`, credencial segura).
3. **Acceso discreto:** ruta de login no enlazada públicamente
   (`/auth/admin/login`) o login Google restringido a su email, según se valide.
4. **Capacidades:** todo lo del Admin **+** gestionar Admins, ver auditoría
   completa, cambiar settings críticos, "modo mantenimiento".
5. **Protección extra:** acciones del Superadmin siempre quedan en `audit_logs`.

> El Admin nunca debe poder detectar, listar, editar ni eliminar al Superadmin.
> Esto se garantiza con filtros a nivel de servicio/repositorio y guards.

---

## 5. Matriz de roles y permisos

| Capacidad | SA | AD | DO | ES |
|-----------|----|----|----|----|
| Ver contenido (diccionario, multimedia, info) | ✅ | ✅ | ✅ | ✅ |
| Jugar y registrar puntajes | ✅ | ✅ | ✅ | ✅ |
| Ver guías de su docente | — | — | — | ✅ |
| Subir respuestas a guías | — | — | — | ✅ |
| Ver sus calificaciones/comentarios | — | — | — | ✅ |
| Crear/editar clases | ✅ | ✅ | ✅(propias) | — |
| Asignar estudiantes a su clase | ✅ | ✅ | ✅(propias) | — |
| Asociar carpeta Drive de guías | ✅ | ✅ | ✅(propias) | — |
| Sincronizar/gestionar guías | ✅ | ✅ | ✅(propias) | — |
| Calificar y comentar entregas | ✅ | ✅ | ✅(sus alumnos) | — |
| CRUD diccionario/multimedia/juegos/info | ✅ | ✅ | — | — |
| CRUD categorías | ✅ | ✅ | ✅(guías propias) | — |
| Gestionar usuarios y roles | ✅ | ✅ | — | — |
| Gestionar Admins | ✅ | — | — | — |
| Configuración crítica / Drive global | ✅ | parcial | — | — |
| Ver auditoría | ✅ | ✅ | — | — |
| Existir/ser visible | oculto | ✅ | ✅ | ✅ |

> "propias/sus alumnos" = guard de **propiedad de recurso**: el docente solo
> opera sobre sus clases, estudiantes y entregas.

---

## 6. Implementación de la autorización (NestJS)

```mermaid
flowchart TB
    Req["Petición HTTP"] --> JG["JwtAuthGuard<br/>(valida token, carga user)"]
    JG --> RG["RolesGuard<br/>(@Roles requeridos)"]
    RG --> OG["ResourceOwnerGuard<br/>(¿es dueño / su alumno?)"]
    OG --> Ctrl["Controller → Service"]
    JG -.401.-> Rej[Rechazo]
    RG -.403.-> Rej
    OG -.403.-> Rej
```

- `@Roles('admin','teacher')` declara roles permitidos por endpoint.
- `JwtAuthGuard` decodifica el JWT y adjunta `req.user` (id, rol).
- `RolesGuard` compara el rol del usuario con los roles requeridos.
- `ResourceOwnerGuard` verifica relaciones (ej.: `submission.student_id ===
  user.id`, o que el alumno pertenezca a una clase del docente).
- Decorador `@CurrentUser()` inyecta el usuario en los servicios.

---

## 7. Contenido del JWT (claims)

```json
{
  "sub": 123,
  "email": "user@dominio.com",
  "role": "teacher",
  "iat": 1700000000,
  "exp": 1700000900
}
```

- **No** se guardan datos sensibles ni permisos completos en el token (el rol
  basta; los permisos finos se resuelven en backend).
- Access token **corto** (≈15 min); refresh token **largo** (≈7 días) y rotativo.

---

## 8. Acceso de emergencia para Admin/Superadmin

Para no quedar bloqueados si Google falla o para el bootstrap inicial:
- `POST /auth/admin/login` con email + contraseña (hash `argon2`/`bcrypt` en
  `users.password_hash`).
- Limitado por rate limiting y solo habilitado para roles administrativos.
- A validar (decisión D-5): si se desea, se desactiva en producción.

---

## 9. Buenas prácticas de seguridad aplicadas

- TLS obligatorio (Coolify gestiona certificados).
- Secrets (client secret de Google, secreto JWT) **solo** en variables de
  entorno, nunca en el repo.
- Rotación de refresh tokens + revocación en logout.
- Rate limiting en `/auth/*` y uploads.
- Validación de todas las entradas (DTOs).
- Principio de **mínimo privilegio**: cada rol solo lo que necesita.
- Auditoría de acciones administrativas.
