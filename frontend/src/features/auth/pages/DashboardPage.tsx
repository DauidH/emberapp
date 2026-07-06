import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { apiFetch } from '../../../lib/apiClient';
import { useAuth } from '../context/AuthContext';

interface DashboardData {
  message: string;
  role: string;
}

export function DashboardPage() {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);

  useEffect(() => {
    apiFetch<{ data: DashboardData }>('/users/me/dashboard')
      .then((res: { data: DashboardData }) => setDashboard(res.data))
      .catch(console.error);
  }, []);

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold text-gray-900">Inicio</h1>
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <p className="text-lg text-gray-800">
          {dashboard?.message ?? `Hola, ${user?.name}`}
        </p>
        <p className="mt-2 text-sm text-gray-500">
          Explora el{' '}
          <Link to="/app/dictionary" className="text-ember-700 underline">
            diccionario Emberá
          </Link>
          . Los demás módulos (guías, multimedia, juegos) llegarán en las
          siguientes fases.
        </p>
      </div>
    </div>
  );
}
