import { useEffect, useRef, useState } from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../features/auth/context/AuthContext';

type NavItem = {
  to: string;
  label: string;
  isActive: (path: string) => boolean;
};

const ROLE_LABELS: Record<string, string> = {
  superadmin: 'Superadministrador',
  admin: 'Administrador',
  teacher: 'Docente',
  student: 'Estudiante',
};

function navLinkClass(active: boolean, variant: 'app' | 'admin' = 'app') {
  if (variant === 'admin') {
    return `rounded-lg px-3 py-1.5 text-sm transition ${
      active
        ? 'bg-white font-semibold text-ember-800 shadow-sm ring-1 ring-gray-200'
        : 'text-gray-600 hover:bg-white/70 hover:text-ember-700'
    }`;
  }
  return `text-sm transition ${
    active
      ? 'font-semibold text-ember-800'
      : 'text-gray-600 hover:text-ember-700'
  }`;
}

function userInitials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
}

export function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const path = location.pathname;
  const menuRef = useRef<HTMLDivElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const isStaff =
    user?.role === 'admin' ||
    user?.role === 'superadmin' ||
    user?.role === 'teacher';

  const isAdmin =
    user?.role === 'admin' || user?.role === 'superadmin';

  const isStudent = user?.role === 'student';
  const inAdminArea = path.startsWith('/admin');

  const appNav: NavItem[] = [
    { to: '/app', label: 'Inicio', isActive: (p) => p === '/app' },
    {
      to: '/app/dictionary',
      label: 'Diccionario',
      isActive: (p) => p.startsWith('/app/dictionary'),
    },
    {
      to: '/app/multimedia',
      label: 'Multimedia',
      isActive: (p) => p.startsWith('/app/multimedia'),
    },
    {
      to: '/app/games',
      label: 'Juegos',
      isActive: (p) => p.startsWith('/app/games'),
    },
    ...(isStudent
      ? [
          {
            to: '/app/guides',
            label: 'Guías',
            isActive: (p: string) => p.startsWith('/app/guides'),
          },
        ]
      : []),
  ];

  const adminNav: NavItem[] = [
    ...(isStaff
      ? [
          {
            to: '/admin/guides',
            label: 'Guías y entregas',
            isActive: (p: string) =>
              p.startsWith('/admin/guides') ||
              p.startsWith('/admin/classes'),
          },
          {
            to: '/admin/classes',
            label: 'Clases',
            isActive: (p: string) => p.startsWith('/admin/classes'),
          },
        ]
      : []),
    ...(isAdmin
      ? [
          {
            to: '/admin/dictionary',
            label: 'Diccionario',
            isActive: (p: string) => p.startsWith('/admin/dictionary'),
          },
          {
            to: '/admin/multimedia',
            label: 'Multimedia',
            isActive: (p: string) => p.startsWith('/admin/multimedia'),
          },
          {
            to: '/admin/games',
            label: 'Juegos',
            isActive: (p: string) => p.startsWith('/admin/games'),
          },
        ]
      : []),
  ];

  useEffect(() => {
    setMenuOpen(false);
  }, [path]);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [menuOpen]);

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    navigate('/login');
  };

  const openAdmin = () => {
    setMenuOpen(false);
    navigate('/admin/guides');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-4">
          <div className="flex flex-wrap items-center gap-6">
            <Link to="/app" className="text-xl font-bold text-ember-800">
              EmberApp
            </Link>
            <nav
              className="flex flex-wrap items-center gap-4"
              aria-label="Navegación principal"
            >
              {appNav.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className={navLinkClass(item.isActive(path), 'app')}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>

          {user && (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                className="flex items-center gap-2 rounded-lg border border-gray-200 px-2 py-1.5 text-sm text-gray-700 transition hover:bg-gray-50"
                aria-expanded={menuOpen}
                aria-haspopup="menu"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ember-100 text-xs font-semibold text-ember-800">
                  {userInitials(user.name)}
                </span>
                <span className="hidden max-w-[140px] truncate sm:inline">
                  {user.name}
                </span>
                <svg
                  className={`h-4 w-4 text-gray-400 transition ${menuOpen ? 'rotate-180' : ''}`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                  aria-hidden
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-xl border border-gray-200 bg-white py-1 shadow-lg"
                >
                  <div className="border-b border-gray-100 px-4 py-3">
                    <p className="truncate text-sm font-medium text-gray-900">
                      {user.name}
                    </p>
                    <p className="mt-0.5 text-xs text-gray-500">
                      {ROLE_LABELS[user.role] ?? user.role}
                    </p>
                  </div>

                  {isStaff && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={openAdmin}
                      className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-gray-700 transition hover:bg-gray-50"
                    >
                      <svg
                        className="h-4 w-4 text-gray-400"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={1.8}
                        aria-hidden
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                        />
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                        />
                      </svg>
                      Administración
                    </button>
                  )}

                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-red-600 transition hover:bg-red-50"
                  >
                    <svg
                      className="h-4 w-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={1.8}
                      aria-hidden
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h6a2 2 0 012 2v1"
                      />
                    </svg>
                    Cerrar sesión
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {isStaff && inAdminArea && (
          <div className="border-t border-gray-200 bg-gray-50">
            <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-1 px-4 py-2.5">
              <nav
                className="flex flex-wrap items-center gap-1"
                aria-label="Administración"
              >
                {adminNav.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={navLinkClass(item.isActive(path), 'admin')}
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}
