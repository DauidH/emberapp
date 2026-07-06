import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../../../lib/apiClient';
import type { Category } from '../../../types/dictionary';

export function DictionaryHomePage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch<{ data: Category[] }>('/dictionary/categories')
      .then((res) => setCategories(res.data))
      .catch((e) => setError(e instanceof Error ? e.message : 'Error'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <p className="text-gray-500">Cargando categorías...</p>;
  }

  if (error) {
    return <p className="text-red-600">{error}</p>;
  }

  return (
    <div>
      <h1 className="mb-2 text-2xl font-bold text-ember-800">Diccionario</h1>
      <p className="mb-6 text-sm text-gray-500">
        Explora palabras en español y emberá por categoría.
      </p>

      {categories.length === 0 ? (
        <p className="rounded-lg border border-dashed border-gray-300 p-8 text-center text-gray-500">
          Aún no hay categorías en el diccionario.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/app/dictionary/${cat.id}`}
              className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition hover:border-ember-300 hover:shadow-md"
            >
              <h2 className="text-lg font-semibold text-gray-900">{cat.name}</h2>
              {cat.nameEmb && (
                <p className="text-sm font-medium text-ember-700">
                  {cat.nameEmb}
                </p>
              )}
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
