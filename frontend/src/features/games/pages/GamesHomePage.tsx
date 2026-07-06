import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../../../lib/apiClient';
import type { Game } from '../../../types/games';
import '../engine/registerGames';

export function GamesHomePage() {
  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch<{ data: Game[] }>('/games')
      .then((res) => setGames(res.data))
      .catch((e) => setError(e instanceof Error ? e.message : 'Error'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <p className="text-gray-500">Cargando juegos...</p>;
  }

  if (error) {
    return <p className="text-red-600">{error}</p>;
  }

  return (
    <div>
      <h1 className="mb-2 text-2xl font-bold text-ember-800">
        Juegos educativos
      </h1>
      <p className="mb-6 text-sm text-gray-500">
        Practica el idioma emberá con actividades interactivas.
      </p>

      {games.length === 0 ? (
        <p className="rounded-lg border border-dashed border-gray-300 p-8 text-center text-gray-500">
          Aún no hay juegos disponibles.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {games.map((game) => (
            <Link
              key={game.id}
              to={`/app/games/${game.id}`}
              className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition hover:border-ember-300 hover:shadow-md"
            >
              <h2 className="text-lg font-semibold text-gray-900">{game.name}</h2>
              {game.description && (
                <p className="mt-1 text-sm text-gray-500">{game.description}</p>
              )}
              <span className="mt-3 inline-block text-sm text-ember-700">
                Jugar →
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
