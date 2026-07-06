import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiFetch } from '../../../lib/apiClient';
import type { Guide, Submission } from '../../../types/guides';

export function GuideSubmissionsPage() {
  const { guideId } = useParams<{ guideId: string }>();
  const id = Number(guideId);

  const [guide, setGuide] = useState<Guide | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [scores, setScores] = useState<Record<number, string>>({});
  const [comments, setComments] = useState<Record<number, string>>({});
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    const [guideRes, subsRes] = await Promise.all([
      apiFetch<{ data: Guide }>(`/guides/${id}`),
      apiFetch<{ data: Submission[] }>(`/guides/${id}/submissions`),
    ]);
    setGuide(guideRes.data);
    setSubmissions(subsRes.data);
    const initialScores: Record<number, string> = {};
    subsRes.data.forEach((s) => {
      if (s.grade) initialScores[s.id] = String(s.grade.score);
    });
    setScores(initialScores);
  };

  useEffect(() => {
    if (!id) return;
    load().catch((err) =>
      setError(err instanceof Error ? err.message : 'Error al cargar'),
    );
  }, [id]);

  const handleGrade = async (submissionId: number) => {
    const score = Number(scores[submissionId]);
    if (Number.isNaN(score)) return;
    setError('');
    setMessage('');
    try {
      await apiFetch(`/submissions/${submissionId}/grade`, {
        method: 'POST',
        body: JSON.stringify({ score, maxScore: 100 }),
      });
      setMessage('Calificación guardada');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al calificar');
    }
  };

  const handleComment = async (submissionId: number) => {
    const body = comments[submissionId]?.trim();
    if (!body) return;
    setError('');
    try {
      await apiFetch(`/submissions/${submissionId}/comments`, {
        method: 'POST',
        body: JSON.stringify({ body }),
      });
      setComments((prev) => ({ ...prev, [submissionId]: '' }));
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al comentar');
    }
  };

  return (
    <div>
      <Link
        to="/admin/guides"
        className="mb-4 inline-block text-sm text-ember-700 hover:underline"
      >
        ← Volver a guías
      </Link>

      <h1 className="mb-2 text-2xl font-bold text-ember-800">
        Entregas{guide ? `: ${guide.title}` : ''}
      </h1>

      {message && (
        <p className="mb-4 rounded-lg bg-green-50 px-4 py-2 text-sm text-green-800">
          {message}
        </p>
      )}
      {error && (
        <p className="mb-4 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <ul className="space-y-4">
        {submissions.map((sub) => (
          <li
            key={sub.id}
            className="rounded-lg border border-gray-200 bg-white p-4"
          >
            <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-medium text-gray-900">
                  {sub.studentName ?? `Estudiante #${sub.studentId}`}
                </p>
                <p className="text-sm text-gray-500">
                  Intento {sub.attemptNumber} ·{' '}
                  {new Date(sub.submittedAt).toLocaleString()} ·{' '}
                  <span className="capitalize">{sub.status}</span>
                </p>
                {sub.fileName && (
                  <p className="text-sm text-gray-600">{sub.fileName}</p>
                )}
              </div>
              {sub.webViewLink && (
                <a
                  href={sub.webViewLink}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm text-ember-700 hover:underline"
                >
                  Ver en Drive
                </a>
              )}
            </div>

            <div className="mb-3 flex flex-wrap items-end gap-3">
              <div>
                <label className="mb-1 block text-xs text-gray-500">
                  Nota (0-100)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={scores[sub.id] ?? ''}
                  onChange={(e) =>
                    setScores((prev) => ({ ...prev, [sub.id]: e.target.value }))
                  }
                  className="w-24 rounded border border-gray-300 px-2 py-1 text-sm"
                />
              </div>
              <button
                type="button"
                onClick={() => handleGrade(sub.id)}
                className="rounded-lg bg-ember-700 px-3 py-1.5 text-sm text-white hover:bg-ember-800"
              >
                Guardar nota
              </button>
              {sub.grade && (
                <span className="text-sm text-gray-500">
                  Actual: {sub.grade.score}/{sub.grade.maxScore}
                </span>
              )}
            </div>

            {sub.comments && sub.comments.length > 0 && (
              <ul className="mb-3 space-y-1 rounded bg-gray-50 p-3 text-sm">
                {sub.comments.map((c) => (
                  <li key={c.id}>
                    <strong>{c.author.name}:</strong> {c.body}
                  </li>
                ))}
              </ul>
            )}

            <div className="flex gap-2">
              <input
                value={comments[sub.id] ?? ''}
                onChange={(e) =>
                  setComments((prev) => ({
                    ...prev,
                    [sub.id]: e.target.value,
                  }))
                }
                placeholder="Comentario para el estudiante"
                className="flex-1 rounded border border-gray-300 px-3 py-1.5 text-sm"
              />
              <button
                type="button"
                onClick={() => handleComment(sub.id)}
                className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-50"
              >
                Comentar
              </button>
            </div>
          </li>
        ))}
        {submissions.length === 0 && (
          <li className="rounded-lg border border-dashed border-gray-300 py-8 text-center text-gray-500">
            Aún no hay entregas para esta guía.
          </li>
        )}
      </ul>
    </div>
  );
}
