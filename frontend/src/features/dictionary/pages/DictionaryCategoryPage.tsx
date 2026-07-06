import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiFetch } from '../../../lib/apiClient';
import { AudioPlayer } from '../../../components/ui/AudioPlayer';
import type { Category, Word } from '../../../types/dictionary';

export function DictionaryCategoryPage() {
  const { categoryId } = useParams<{ categoryId: string }>();
  const [category, setCategory] = useState<Category | null>(null);
  const [words, setWords] = useState<Word[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!categoryId) return;

    Promise.all([
      apiFetch<{ data: Category }>(`/categories/${categoryId}`),
      apiFetch<{ data: Word[] }>(
        `/dictionary/categories/${categoryId}/words`,
      ),
    ])
      .then(([catRes, wordsRes]) => {
        setCategory(catRes.data);
        setWords(wordsRes.data);
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Error'))
      .finally(() => setLoading(false));
  }, [categoryId]);

  if (loading) {
    return <p className="text-gray-500">Cargando palabras...</p>;
  }

  if (error) {
    return <p className="text-red-600">{error}</p>;
  }

  return (
    <div>
      <Link
        to="/app/dictionary"
        className="mb-4 inline-block text-sm text-ember-700 hover:underline"
      >
        ← Volver al diccionario
      </Link>
      <h1 className="text-2xl font-bold text-ember-800">
        {category?.name ?? 'Categoría'}
      </h1>
      {category?.nameEmb && (
        <p className="mb-6 text-lg font-medium text-ember-600">
          {category.nameEmb}
        </p>
      )}
      {!category?.nameEmb && <div className="mb-6" />}

      {words.length === 0 ? (
        <p className="text-gray-500">No hay palabras en esta categoría.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {words.map((word) => (
            <article
              key={word.id}
              className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
            >
              {word.imageUrl && (
                <img
                  src={word.imageUrl}
                  alt={word.textEs}
                  className="mb-4 h-32 w-full rounded-lg object-cover"
                />
              )}
              <div className="mb-3">
                <p className="text-lg font-semibold text-gray-900">
                  {word.textEs}
                </p>
                <p className="text-lg text-ember-700">{word.textEmb}</p>
              </div>
              <div className="flex flex-col gap-3">
                <AudioPlayer label="Español" url={word.audioEsUrl} />
                <AudioPlayer label="Emberá" url={word.audioEmbUrl} />
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
