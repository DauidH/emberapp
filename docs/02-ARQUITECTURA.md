# 02 · Arquitectura del sistema

## 1. Visión general

EmberApp sigue una arquitectura **cliente-servidor desacoplada** de 3 capas, con
almacenamiento híbrido (base de datos relacional + archivos en servidor +
archivos pesados en Google Drive).

```mermaid
flowchart TB
    subgraph Cliente["🖥️ Cliente (Navegador)"]
        SPA["React SPA<br/>React Router + TailwindCSS"]
    end

    subgraph Servidor["☁️ Servidor Ubuntu + Coolify (Docker)"]
        API["NestJS API REST"]
        STATIC["Almacén de archivos estáticos<br/>(imágenes / audios)"]
        DB[("MariaDB")]
    end

    subgraph Google["🔵 Google Cloud"]
        OAUTH["Google OAuth 2.0"]
        DRIVE["Google Drive API<br/>(Guías y Respuestas)"]
    end

    SPA -- "HTTPS / JSON (REST)" --> API
    SPA -- "Login" --> OAUTH
    OAUTH -- "token / perfil" --> API
    API -- "SQL" --> DB
    API -- "lee/escribe archivos" --> STATIC
    API -- "lista/sube/descarga" --> DRIVE
    SPA -- "sirve media (URL)" --> STATIC
```

### ¿Por qué esta arquitectura?

- **Frontend y backend desacoplados:** permiten evolucionar y desplegar por
  separado, y abren la puerta a futuros clientes (app móvil, PWA) que consuman la
  misma API.
- **API REST stateless:** simple, cacheable, fácil de documentar y testear.
- **Almacenamiento híbrido:** los archivos pequeños y muy consultados del
  diccionario/multimedia viven en el servidor (baja latencia, control total);
  los archivos pesados y de flujo educativo (guías/respuestas) viven en Drive
  (lo pide el negocio y ahorra almacenamiento propio).

## 2. Capas y responsabilidades

| Capa | Tecnología | Responsabilidad |
|------|------------|-----------------|
| **Presentación** | React + Router + Tailwind | UI, navegación, estado de cliente, llamadas a la API. **No** contiene lógica de negocio ni reglas de autorización. |
| **Aplicación / Dominio** | NestJS | Lógica de negocio, validación, autorización por rol, orquestación de Drive y archivos, reglas de los módulos. |
| **Persistencia** | MariaDB | Datos estructurados: usuarios, categorías, palabras, metadatos de guías, calificaciones, puntajes, configuración. |
| **Almacenamiento de archivos** | Servidor (FS/volumen) + Google Drive | Binarios: imágenes/audios (servidor); guías/respuestas (Drive). |
| **Identidad** | Google OAuth 2.0 | Autenticación del usuario. La autorización es propia (roles en BD). |

## 3. Vista de componentes del backend (módulos NestJS)

```mermaid
flowchart LR
    subgraph NestJS
        Auth[Auth Module]
        Users[Users Module]
        Cat[Categories Module]
        Guides[Guides Module]
        Subs[Submissions Module]
        Dict[Dictionary Module]
        Media[Multimedia Module]
        Games[Games Module]
        Info[Info Module]
        Files[Files / Storage Module]
        Drive[Google Drive Module]
        Config[Config / Settings Module]
        Audit[Audit Module]
    end

    Auth --> Users
    Guides --> Drive
    Subs --> Drive
    Guides --> Cat
    Dict --> Cat
    Dict --> Files
    Media --> Files
    Games --> Media
    Info --> Files
    Guides -.audita.-> Audit
    Subs -.audita.-> Audit
```

Cada módulo es **autónomo**: tiene su controlador (rutas), su servicio (lógica),
sus DTOs (validación de entrada/salida) y su entidad (mapeo a BD). Esto cumple el
principio de *separación de responsabilidades* y permite crecer módulo por
módulo (ver [`14-PLAN-DE-FASES.md`](14-PLAN-DE-FASES.md)).

## 4. Flujo de una petición típica (ejemplo: listar palabras)

```mermaid
sequenceDiagram
    participant U as Usuario (React)
    participant API as NestJS Controller
    participant G as Guard (JWT + Roles)
    participant S as Service (Dictionary)
    participant DB as MariaDB

    U->>API: GET /api/v1/dictionary/categories/5/words (Bearer JWT)
    API->>G: ¿token válido? ¿rol permitido?
    G-->>API: OK
    API->>S: getWords(categoryId=5)
    S->>DB: SELECT * FROM words WHERE category_id=5 AND is_active=1
    DB-->>S: filas
    S-->>API: WordDto[]
    API-->>U: 200 OK + JSON
```

## 5. Modelo de despliegue (Coolify / Docker)

```mermaid
flowchart TB
    subgraph VPS["Servidor Ubuntu (Coolify)"]
        direction TB
        RP["Reverse Proxy / TLS<br/>(Traefik, gestionado por Coolify)"]
        subgraph Stack["Stack EmberApp (docker-compose)"]
            FE["Contenedor Frontend<br/>(Nginx sirviendo build React)"]
            BE["Contenedor Backend<br/>(NestJS Node)"]
            DBC["Contenedor MariaDB"]
            VOL[("Volumen: /uploads<br/>imágenes y audios")]
            DBVOL[("Volumen: datos MariaDB")]
        end
    end
    Internet((Internet)) -- HTTPS --> RP
    RP --> FE
    RP --> BE
    BE --> DBC
    BE --> VOL
    DBC --> DBVOL
```

### Decisiones de despliegue
- **Un reverse proxy** (gestionado por Coolify) termina TLS y enruta:
  `app.dominio` → frontend, `api.dominio` (o `/api`) → backend.
- **Volúmenes persistentes** para `/uploads` (archivos) y datos de MariaDB. Esto
  evita pérdida de datos entre redeploys.
- **Variables de entorno** gestionadas por Coolify (secrets de Google, JWT,
  credenciales de BD). Nunca se commitean al repositorio.
- **Backups:** dump periódico de MariaDB + copia del volumen `/uploads`
  (ver [`13-RIESGOS-TECNICOS.md`](13-RIESGOS-TECNICOS.md)).

## 6. Estrategia de almacenamiento de archivos (resumen)

| Tipo de archivo | Dónde | Por qué |
|-----------------|-------|---------|
| Imágenes de palabras | Servidor (`/uploads`) | Pequeñas, muy consultadas, baja latencia, control total. |
| Audios (ES/Emberá) | Servidor (`/uploads`) | Igual que imágenes; reproducción inmediata. |
| Imágenes/portadas multimedia | Servidor (`/uploads`) | Igual criterio. |
| **Guías (PDF/otros)** | **Google Drive** | Lo pide el negocio; el docente gestiona su propia carpeta. |
| **Respuestas de estudiantes** | **Google Drive** | Flujo educativo; carpeta B configurada. |
| Manuales / PDFs de Información | A validar (servidor o Drive) | Ver decisión abierta en [`03`](03-STACK-Y-DECISIONES.md). |

## 7. Seguridad transversal (resumen)

- **TLS** en todo el tráfico (gestionado por Coolify).
- **Autenticación** vía Google OAuth; **sesión** mediante JWT propio.
- **Autorización** por rol y por propiedad del recurso (un docente solo ve sus
  estudiantes; un estudiante solo ve sus entregas), validada **siempre en el
  backend**.
- **Validación de entrada** con DTOs (`class-validator`).
- **Auditoría** de acciones sensibles (módulo Audit).
- Detalle completo en [`08-AUTENTICACION-Y-ROLES.md`](08-AUTENTICACION-Y-ROLES.md)
  y [`13-RIESGOS-TECNICOS.md`](13-RIESGOS-TECNICOS.md).

## 8. Diagrama de contexto (C4 nivel 1)

```mermaid
flowchart TB
    Est["👩‍🎓 Estudiante"] --> EA
    Doc["👨‍🏫 Docente"] --> EA
    Adm["🛠️ Administrador"] --> EA
    EA["EmberApp<br/>(Plataforma web)"]
    EA --> GO["Google OAuth"]
    EA --> GD["Google Drive"]
    EA --> DB[("MariaDB")]
```
