# 04 · Estructura de carpetas — Frontend (React)

## 1. Enfoque: arquitectura por *features*

En lugar de agrupar por tipo técnico (todos los componentes juntos, todos los
hooks juntos…), agrupamos **por funcionalidad** (`features/`). Cada módulo del
producto (auth, dictionary, guides, multimedia, games, info, admin) es una
carpeta autónoma con sus componentes, hooks, servicios y rutas.

**¿Por qué?**
- Escala mejor: añadir un módulo = añadir una carpeta, sin tocar el resto.
- Cohesión alta y acoplamiento bajo (todo lo de una feature está junto).
- Coincide con la modularidad del backend (mismo lenguaje mental).

> El monorepo (front + back juntos) es opcional. Por defecto proponemos **dos
> proyectos separados** (`frontend/` y `backend/`) en el mismo repositorio raíz,
> más una carpeta `docs/` compartida.

## 2. Árbol propuesto del repositorio raíz

```
emberapp/
├── README.md
├── docs/                      # 📚 toda la documentación (este conjunto de .md)
├── frontend/                  # 🖥️ React SPA
├── backend/                   # ☁️ NestJS API  (ver doc 05)
└── deploy/                    # 🐳 docker-compose, configs de Coolify, nginx
```

## 3. Árbol propuesto del Frontend

> Extensiones `.tsx/.ts` asumiendo TypeScript (decisión D-1). Si se elige
> JavaScript, serían `.jsx/.js`; la estructura no cambia.

```
frontend/
├── public/                       # estáticos públicos (favicon, manifest)
├── index.html
├── package.json
├── vite.config.ts                # bundler (Vite, rápido y moderno)
├── tailwind.config.js
├── postcss.config.js
├── .env.example                  # variables (VITE_API_URL, GOOGLE_CLIENT_ID...)
├── .eslintrc / .prettierrc
└── src/
    ├── main.tsx                  # punto de entrada (monta React + Router)
    ├── App.tsx                   # layout raíz + providers globales
    │
    ├── app/                      # configuración transversal de la app
    │   ├── router.tsx            # definición central de rutas (React Router)
    │   ├── providers.tsx         # QueryClient, Auth, Theme, etc.
    │   └── queryClient.ts        # config TanStack Query
    │
    ├── routes/                   # composición de rutas por área (lazy loaded)
    │   ├── PublicRoutes.tsx
    │   ├── StudentRoutes.tsx
    │   ├── TeacherRoutes.tsx
    │   └── AdminRoutes.tsx
    │
    ├── features/                 # ⭐ el corazón: una carpeta por feature
    │   ├── auth/
    │   │   ├── components/        # LoginButton, GoogleCallback...
    │   │   ├── hooks/             # useAuth, useCurrentUser
    │   │   ├── services/          # auth.api.ts (llamadas al backend)
    │   │   ├── context/           # AuthContext / AuthProvider
    │   │   ├── types.ts
    │   │   └── pages/             # LoginPage, LogoutPage
    │   │
    │   ├── dictionary/
    │   │   ├── components/        # CategoryCard, WordCard, AudioPlayer...
    │   │   ├── hooks/             # useCategories, useWords
    │   │   ├── services/          # dictionary.api.ts
    │   │   ├── types.ts
    │   │   └── pages/             # DictionaryHome, CategoryView
    │   │
    │   ├── guides/
    │   │   ├── components/        # GuideList, GuideViewer, SubmissionUploader
    │   │   ├── hooks/             # useGuides, useSubmissions
    │   │   ├── services/          # guides.api.ts
    │   │   ├── types.ts
    │   │   └── pages/             # GuidesHome, GuideDetail, MyGrades
    │   │
    │   ├── multimedia/
    │   │   ├── components/        # MediaCard, BilingualReader, AudioPlayer
    │   │   ├── hooks/
    │   │   ├── services/
    │   │   ├── types.ts
    │   │   └── pages/             # MultimediaHome, ContentDetail
    │   │
    │   ├── games/
    │   │   ├── engine/            # registro/framework de juegos (flexible)
    │   │   │   ├── GameRegistry.ts
    │   │   │   └── GameContainer.tsx
    │   │   ├── games/             # un subdirectorio por juego concreto
    │   │   │   ├── word-meaning/
    │   │   │   ├── sound-meaning/
    │   │   │   └── puzzle/
    │   │   ├── hooks/             # useScore, useGameSession
    │   │   ├── services/          # games.api.ts (puntajes)
    │   │   └── pages/             # GamesHome, GamePlay
    │   │
    │   ├── info/
    │   │   ├── components/        # PdfViewer, CreditsList
    │   │   ├── services/
    │   │   └── pages/             # ManualsPage, RightsPage, CreditsPage
    │   │
    │   └── admin/                 # 🛠️ panel administrativo (ver doc 10)
    │       ├── components/        # DataTable, CrudForm, OrderableList...
    │       ├── layout/            # AdminLayout, Sidebar, Topbar
    │       ├── hooks/
    │       ├── services/          # admin.api.ts por recurso
    │       └── pages/
    │           ├── users/
    │           ├── categories/
    │           ├── dictionary/
    │           ├── guides/
    │           ├── multimedia/
    │           ├── games/
    │           ├── info/
    │           └── settings/      # config + Google Drive
    │
    ├── components/                # componentes UI genéricos y reutilizables
    │   ├── ui/                    # Button, Input, Modal, Card, Spinner, Toast
    │   ├── layout/                # AppShell, Navbar, Footer, PageContainer
    │   └── feedback/              # ErrorBoundary, EmptyState, LoadingState
    │
    ├── hooks/                     # hooks globales (useDebounce, useMediaQuery)
    │
    ├── lib/                       # utilidades transversales
    │   ├── apiClient.ts           # cliente HTTP (axios) + interceptores JWT
    │   ├── queryKeys.ts           # claves centralizadas de TanStack Query
    │   └── utils.ts
    │
    ├── config/
    │   ├── env.ts                 # lee y valida variables de entorno
    │   └── constants.ts           # constantes NO de negocio (ej. timeouts)
    │
    ├── guards/                    # protección de rutas por rol
    │   ├── RequireAuth.tsx
    │   └── RequireRole.tsx
    │
    ├── i18n/                      # textos de UI (ES/Emberá) si se necesita
    │
    ├── styles/
    │   └── index.css              # Tailwind base + capas
    │
    └── types/                     # tipos globales / contratos de API
        └── api.ts
```

## 4. Convenciones del frontend

| Tema | Convención |
|------|------------|
| Nombres de componentes | `PascalCase.tsx` (ej. `WordCard.tsx`) |
| Hooks | `useAlgo.ts` |
| Servicios API | `recurso.api.ts`, una función por endpoint |
| Estado de servidor | **TanStack Query** (no guardar datos del server en estado global manual) |
| Estado de UI local | `useState`/`useReducer` o Context puntual |
| Estilos | **TailwindCSS** utilitario; componentes UI base reutilizables en `components/ui` |
| Rutas | definidas en `app/router.tsx`, **lazy loading** por feature |
| Autorización en UI | `guards/` solo ocultan/redirigen; **la seguridad real está en el backend** |
| Variables de entorno | prefijo `VITE_`, validadas en `config/env.ts` |

## 5. Estrategia de routing y protección

```mermaid
flowchart TD
    A["/"] --> Login{¿Autenticado?}
    Login -- No --> LP["/login (Google)"]
    Login -- Sí --> Role{Rol}
    Role -- Estudiante --> S["/app/*  (StudentRoutes)"]
    Role -- Docente --> T["/teacher/*  (TeacherRoutes)"]
    Role -- Admin/Superadmin --> AD["/admin/*  (AdminRoutes)"]
```

- `RequireAuth` envuelve rutas privadas; redirige a `/login` si no hay sesión.
- `RequireRole` valida el rol; si no corresponde, muestra 403 o redirige.
- El menú/UI se adapta al rol, **pero** cada endpoint vuelve a validar permisos
  en el backend (defensa en profundidad).

## 6. Por qué Vite (y no CRA)
- Más rápido en desarrollo (HMR instantáneo) y build optimizado.
- Soporte de primera para React + TS + Tailwind.
- CRA está descontinuado. (Si prefieres Next.js, lo discutimos; para una SPA pura
  con API separada, Vite es el camino más simple y directo.)
