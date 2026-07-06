import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiFetch } from '../../../lib/apiClient';
import { useAuth } from '../../auth/context/AuthContext';
import { GameContainer } from '../engine/GameContainer';
import '../engine/registerGames';
import type { Game, GameConfig, LeaderboardEntry } from '../../../types/games';

export function GamePlayPage() {
  const { gameId } = useParams<{ gameId: string }>();
  const id = Number(gameId);
  const { user } = useAuth();

  const [game, setGame] = useState<Game | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [lastScore, setLastScore] = useState<number | null>(null);
  const [scoreMessage, setScoreMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadLeaderboard = () =>
    apiFetch<{ data: LeaderboardEntry[] }>(`/games/${id}/leaderboard`).then(
      (res) => setLeaderboard(res.data),
    );

  useEffect(() => {
    if (!id) return;
    Promise.all([
      apiFetch<{ data: Game }>(`/games/${id}`),
      loadLeaderboard(),
    ])
      .then(([gameRes]) => setGame(gameRes.data))
      .catch((e) => setError(e instanceof Error ? e.message : 'Error'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleComplete = async (
    score: number,
    details: Record<string, unknown>,
  ) => {
    setLastScore(score);
    if (user?.role !== 'student') {
      setScoreMessage('Solo los estudiantes guardan puntaje en el ranking.');
      return;
    }
    try {
      await apiFetch(`/games/${id}/scores`, {
        method: 'POST',
        body: JSON.stringify({ score, details }),
      });
      setScoreMessage('Puntaje guardado en el ranking.');
      await loadLeaderboard();
    } catch (e) {
      setScoreMessage(e instanceof Error ? e.message : 'No se pudo guardar');
    }
  };

  if (loading) {
    return <p className="text-gray-500">Cargando juego...</p>;
  }

  if (error || !game) {
    return (
      <p className="text-red-600">
        {error || 'Juego no encontrado'}{' '}
        <Link to="/app/games" className="text-ember-700 underline">
          Volver
        </Link>
      </p>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <Link
          to="/app/games"
          className="mb-4 inline-block text-sm text-ember-700 hover:underline"
        >
          ← Volver a juegos
        </Link>
        <h1 className="text-2xl font-bold text-ember-800">{game.name}</h1>
        {game.description && (
          <p className="mt-1 text-sm text-gray-500">{game.description}</p>
        )}
      </div>

      <GameContainer
        gameId={game.id}
        code={game.code}
        config={(game.config as GameConfig | null) ?? null}
        onComplete={handleComplete}
      />

      {lastScore !== null && (
        <p className="text-sm text-gray-600">
          Tu puntaje: <strong>{lastScore}</strong>
          {scoreMessage && ` — ${scoreMessage}`}
        </p>
      )}

      <section className="rounded-xl border border-gray-200 bg-white p-6">
        <h2 className="mb-4 text-lg font-semibold text-gray-800">Ranking</h2>
        {leaderboard.length === 0 ? (
          <p className="text-sm text-gray-500">Aún no hay puntajes.</p>
        ) : (
          <ol className="space-y-2">
            {leaderboard.map((entry) => (
              <li
                key={entry.studentId}
                className="flex items-center justify-between rounded-lg border border-gray-100 px-3 py-2 text-sm"
              >
                <span>
                  <span className="mr-2 font-medium text-ember-800">
                    #{entry.rank}
                  </span>
                  {entry.studentName}
                </span>
                <span className="font-semibold text-gray-800">
                  {entry.bestScore}{' '}
                  <span className="text-xs font-normal text-gray-400">
                    ({entry.attempts} intentos)
                  </span>
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
