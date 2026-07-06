import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiFetch } from '../../../lib/apiClient';
import type { MediaCategory, MediaContent } from '../../../types/multimedia';

export function MultimediaCategoryPage() {
  const { categoryId } = useParams<{ categoryId: string }>();
  const [category, setCategory] = useState<MediaCategory | null>(null);
  const [contents, setContents] = useState<MediaContent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!categoryId) return;

    Promise.all([
      apiFetch<{ data: MediaCategory }>(`/categories/${categoryId}`),
      apiFetch<{ data: MediaContent[] }>(
        `/multimedia/contents?categoryId=${categoryId}`,
      ),
    ])
      .then(([catRes, contentsRes]) => {
        setCategory(catRes.data);
        setContents(contentsRes.data);
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Error'))
      .finally(() => setLoading(false));
  }, [categoryId]);

  if (loading) {
    return <p className="text-gray-500">Cargando contenidos...</p>;
  }

  if (error) {
    return <p className="text-red-600">{error}</p>;
  }

  return (
    <div>
      <Link
        to="/app/multimedia"
        className="mb-4 inline-block text-sm text-ember-700 hover:underline"
      >
        ← Volver a multimedia
      </Link>
      <h1 className="mb-6 text-2xl font-bold text-ember-800">
        {category?.name ?? 'Categoría'}
      </h1>

      {contents.length === 0 ? (
        <p className="text-gray-500">No hay contenidos en esta categoría.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {contents.map((item) => (
            <Link
              key={item.id}
              to={`/app/multimedia/contents/${item.id}`}
              className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition hover:border-ember-300 hover:shadow-md"
            >
              {item.imageUrl && (
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  className="mb-4 h-36 w-full rounded-lg object-cover"
                />
              )}
              <h2 className="text-lg font-semibold text-gray-900">{item.title}</h2>
              {item.textEs && (
                <p className="mt-2 line-clamp-2 text-sm text-gray-600">
                  {item.textEs}
                </p>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
