import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiFetch } from '../../../lib/apiClient';
import { apiUpload } from '../../../lib/apiUpload';
import type { Guide, Submission } from '../../../types/guides';

export function GuideDetailPage() {
  const { guideId } = useParams<{ guideId: string }>();
  const id = Number(guideId);

  const [guide, setGuide] = useState<Guide | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    const [guideRes, subsRes] = await Promise.all([
      apiFetch<{ data: Guide }>(`/guides/${id}`),
      apiFetch<{ data: Submission[] }>('/submissions/mine'),
    ]);
    setGuide(guideRes.data);
    setSubmissions(subsRes.data.filter((s) => s.guideId === id));
  };

  useEffect(() => {
    if (!id) return;
    load()
      .catch((err) =>
        setError(err instanceof Error ? err.message : 'Error al cargar'),
      )
      .finally(() => setLoading(false));
  }, [id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setSubmitting(true);
    setError('');
    setMessage('');
    try {
      const form = new FormData();
      form.append('file', file);
      await apiUpload(`/guides/${id}/submissions`, form);
      setFile(null);
      setMessage('Entrega enviada correctamente');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al entregar');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <p className="text-gray-500">Cargando guía...</p>;
  }

  if (!guide) {
    return (
      <p className="text-red-600">
        Guía no encontrada.{' '}
        <Link to="/app/guides" className="text-ember-700 underline">
          Volver
        </Link>
      </p>
    );
  }

  return (
    <div>
      <Link
        to="/app/guides"
        className="mb-4 inline-block text-sm text-ember-700 hover:underline"
      >
        ← Volver a guías
      </Link>

      <h1 className="mb-2 text-2xl font-bold text-ember-800">{guide.title}</h1>
      {guide.description && (
        <p className="mb-4 text-gray-600">{guide.description}</p>
      )}

      <div className="mb-8 flex flex-wrap gap-3">
        {guide.webViewLink && (
          <a
            href={guide.webViewLink}
            target="_blank"
            rel="noreferrer"
            className="rounded-lg bg-ember-700 px-4 py-2 text-sm font-medium text-white hover:bg-ember-800"
          >
            Abrir en Drive
          </a>
        )}
        {guide.downloadLink && (
          <a
            href={guide.downloadLink}
            target="_blank"
            rel="noreferrer"
            className="rounded-lg border border-ember-700 px-4 py-2 text-sm font-medium text-ember-800 hover:bg-ember-50"
          >
            Descargar
          </a>
        )}
      </div>

      <section className="mb-8 rounded-lg border border-gray-200 bg-white p-6">
        <h2 className="mb-4 text-lg font-semibold text-gray-800">
          Entregar respuesta
        </h2>
        {message && (
          <p className="mb-3 rounded bg-green-50 px-3 py-2 text-sm text-green-800">
            {message}
          </p>
        )}
        {error && (
          <p className="mb-3 rounded bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}
        <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-4">
          <div>
            <label className="mb-1 block text-sm text-gray-600">Archivo</label>
            <input
              type="file"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="text-sm"
              required
            />
          </div>
          <button
            type="submit"
            disabled={submitting || !file}
            className="rounded-lg bg-ember-700 px-4 py-2 text-sm font-medium text-white hover:bg-ember-800 disabled:opacity-50"
          >
            {submitting ? 'Enviando...' : 'Enviar entrega'}
          </button>
        </form>
      </section>

      {submissions.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-semibold text-gray-800">
            Mis entregas
          </h2>
          <ul className="divide-y divide-gray-200 rounded-lg border border-gray-200 bg-white">
            {submissions.map((sub) => (
              <li key={sub.id} className="px-4 py-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-medium text-gray-900">
                      Intento {sub.attemptNumber} — {sub.fileName}
                    </p>
                    <p className="text-sm text-gray-500">
                      {new Date(sub.submittedAt).toLocaleString()} ·{' '}
                      <span className="capitalize">{sub.status}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    {sub.grade && (
                      <span className="rounded bg-ember-100 px-2 py-1 text-sm font-medium text-ember-800">
                        {sub.grade.score}/{sub.grade.maxScore}
                      </span>
                    )}
                    {sub.webViewLink && (
                      <a
                        href={sub.webViewLink}
                        target="_blank"
                        rel="noreferrer"
                        className="text-sm text-ember-700 hover:underline"
                      >
                        Ver archivo
                      </a>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
