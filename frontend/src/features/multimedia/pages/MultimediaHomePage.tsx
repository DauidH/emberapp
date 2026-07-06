import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../../../lib/apiClient';
import type { MediaCategory } from '../../../types/multimedia';

export function MultimediaHomePage() {
  const [categories, setCategories] = useState<MediaCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch<{ data: MediaCategory[] }>('/multimedia/categories')
      .then((res) => setCategories(res.data))
      .catch((e) => setError(e instanceof Error ? e.message : 'Error'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <p className="text-gray-500">Cargando multimedia...</p>;
  }

  if (error) {
    return <p className="text-red-600">{error}</p>;
  }

  return (
    <div>
      <h1 className="mb-2 text-2xl font-bold text-ember-800">Multimedia</h1>
      <p className="mb-6 text-sm text-gray-500">
        Leyendas, territorios y material educativo bilingüe.
      </p>

      {categories.length === 0 ? (
        <p className="rounded-lg border border-dashed border-gray-300 p-8 text-center text-gray-500">
          Aún no hay categorías de multimedia.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/app/multimedia/${cat.id}`}
              className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition hover:border-ember-300 hover:shadow-md"
            >
              <h2 className="text-lg font-semibold text-gray-900">{cat.name}</h2>
              {cat.description && (
                <p className="mt-1 text-sm text-gray-500">{cat.description}</p>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
