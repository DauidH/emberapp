import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../../../lib/apiClient';
import type { Guide } from '../../../types/guides';

export function GuidesHomePage() {
  const [guides, setGuides] = useState<Guide[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ data: Guide[] }>('/guides/mine')
      .then((res) => setGuides(res.data))
      .catch((err) =>
        setError(err instanceof Error ? err.message : 'Error al cargar guías'),
      )
      .finally(() => setLoading(false));
  }, []);

  const byCategory = guides.reduce<Record<string, Guide[]>>((acc, guide) => {
    const key = guide.categoryName ?? `Categoría ${guide.categoryId}`;
    if (!acc[key]) acc[key] = [];
    acc[key].push(guide);
    return acc;
  }, {});

  if (loading) {
    return <p className="text-gray-500">Cargando guías...</p>;
  }

  return (
    <div>
      <h1 className="mb-2 text-2xl font-bold text-ember-800">Mis guías</h1>
      <p className="mb-6 text-gray-600">
        Material de estudio asignado a tus clases.
      </p>

      {error && (
        <p className="mb-4 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      {guides.length === 0 && !error && (
        <p className="rounded-lg border border-dashed border-gray-300 px-4 py-8 text-center text-gray-500">
          No tienes guías asignadas. Pide a tu docente que te incluya en una
          clase.
        </p>
      )}

      <div className="space-y-8">
        {Object.entries(byCategory).map(([category, items]) => (
          <section key={category}>
            <h2 className="mb-3 text-lg font-semibold text-gray-800">
              {category}
            </h2>
            <ul className="divide-y divide-gray-200 rounded-lg border border-gray-200 bg-white">
              {items.map((guide) => (
                <li key={guide.id}>
                  <Link
                    to={`/app/guides/${guide.id}`}
                    className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-ember-50"
                  >
                    <div>
                      <p className="font-medium text-gray-900">{guide.title}</p>
                      <p className="text-sm text-gray-500">{guide.fileName}</p>
                    </div>
                    <span className="text-sm text-ember-700">Ver →</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
