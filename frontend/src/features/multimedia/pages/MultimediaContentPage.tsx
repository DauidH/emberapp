import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiFetch } from '../../../lib/apiClient';
import { AudioPlayer } from '../../../components/ui/AudioPlayer';
import type { MediaContent } from '../../../types/multimedia';

export function MultimediaContentPage() {
  const { contentId } = useParams<{ contentId: string }>();
  const [content, setContent] = useState<MediaContent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!contentId) return;

    apiFetch<{ data: MediaContent }>(`/multimedia/contents/${contentId}`)
      .then((res) => setContent(res.data))
      .catch((e) => setError(e instanceof Error ? e.message : 'Error'))
      .finally(() => setLoading(false));
  }, [contentId]);

  if (loading) {
    return <p className="text-gray-500">Cargando contenido...</p>;
  }

  if (error || !content) {
    return (
      <p className="text-red-600">
        {error || 'Contenido no encontrado.'}{' '}
        <Link to="/app/multimedia" className="text-ember-700 underline">
          Volver
        </Link>
      </p>
    );
  }

  const backTo =
    content.categoryId != null
      ? `/app/multimedia/${content.categoryId}`
      : '/app/multimedia';

  return (
    <div>
      <Link
        to={backTo}
        className="mb-4 inline-block text-sm text-ember-700 hover:underline"
      >
        ← Volver
      </Link>

      <article className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        {content.imageUrl && (
          <img
            src={content.imageUrl}
            alt={content.title}
            className="mb-6 max-h-80 w-full rounded-lg object-cover"
          />
        )}

        <h1 className="mb-2 text-2xl font-bold text-ember-800">
          {content.title}
        </h1>
        {content.categoryName && (
          <p className="mb-6 text-sm text-gray-500">{content.categoryName}</p>
        )}

        <div className="mb-8 grid gap-6 md:grid-cols-2">
          {content.textEs && (
            <section>
              <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-gray-500">
                Español
              </h2>
              <p className="whitespace-pre-wrap text-gray-800">{content.textEs}</p>
              <div className="mt-4">
                <AudioPlayer label="Audio español" url={content.audioEsUrl} />
              </div>
            </section>
          )}
          {content.textEmb && (
            <section>
              <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-gray-500">
                Emberá
              </h2>
              <p className="whitespace-pre-wrap text-ember-800">{content.textEmb}</p>
              <div className="mt-4">
                <AudioPlayer label="Audio emberá" url={content.audioEmbUrl} />
              </div>
            </section>
          )}
        </div>

        {!content.textEs && !content.textEmb && (
          <div className="flex flex-col gap-3">
            <AudioPlayer label="Audio español" url={content.audioEsUrl} />
            <AudioPlayer label="Audio emberá" url={content.audioEmbUrl} />
          </div>
        )}
      </article>
    </div>
  );
}
