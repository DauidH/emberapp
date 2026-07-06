import { useEffect, useState } from 'react';
import { apiFetch } from '../../../lib/apiClient';
import type { Game } from '../../../types/games';
import type { Category } from '../../../types/dictionary';

export function GamesAdminPage() {
  const [games, setGames] = useState<Game[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [code, setCode] = useState('word-meaning');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [questionCount, setQuestionCount] = useState('5');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadGames = () =>
    apiFetch<{ data: Game[] }>('/games?includeInactive=true').then((res) =>
      setGames(res.data),
    );

  const loadCategories = () =>
    apiFetch<{ data: Category[] }>('/dictionary/categories').then((res) =>
      setCategories(res.data),
    );

  useEffect(() => {
    Promise.all([loadGames(), loadCategories()]).catch(console.error);
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      const config: Record<string, unknown> = {};
      if (categoryId) config.categoryId = Number(categoryId);
      if (questionCount) config.questionCount = Number(questionCount);

      await apiFetch('/games', {
        method: 'POST',
        body: JSON.stringify({
          code,
          name,
          description: description || undefined,
          config: Object.keys(config).length > 0 ? config : undefined,
        }),
      });
      setName('');
      setDescription('');
      setMessage('Juego registrado');
      await loadGames();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error');
    }
  };

  const toggleGame = async (id: number, isActive: boolean) => {
    await apiFetch(`/games/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive: !isActive }),
    });
    await loadGames();
  };

  const deleteGame = async (id: number) => {
    if (!confirm('¿Desactivar este juego?')) return;
    await apiFetch(`/games/${id}`, { method: 'DELETE' });
    await loadGames();
  };

  return (
    <div>
      <h1 className="mb-2 text-2xl font-bold text-ember-800">
        Administración de juegos
      </h1>
      <p className="mb-6 text-sm text-gray-500">
        Registra juegos por código. El cliente debe tener el componente
        implementado (p. ej. <code className="text-xs">word-meaning</code>).
      </p>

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

      <form
        onSubmit={handleCreate}
        className="mb-8 rounded-xl border border-gray-200 bg-white p-6"
      >
        <h2 className="mb-4 text-lg font-semibold">Nuevo juego</h2>
        <div className="grid gap-3 md:grid-cols-2">
          <select
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
          >
            <option value="word-meaning">word-meaning (Significado de palabras)</option>
            <option value="sound-meaning">sound-meaning (próximamente)</option>
            <option value="puzzle">puzzle (próximamente)</option>
          </select>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nombre visible"
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
            required
          />
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Descripción"
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm md:col-span-2"
          />
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
          >
            <option value="">Categoría del diccionario (config)</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <input
            type="number"
            min={3}
            max={20}
            value={questionCount}
            onChange={(e) => setQuestionCount(e.target.value)}
            placeholder="Nº de preguntas"
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
        </div>
        <button
          type="submit"
          className="mt-4 rounded-lg bg-ember-700 px-4 py-2 text-sm text-white hover:bg-ember-800"
        >
          Registrar juego
        </button>
      </form>

      <ul className="divide-y divide-gray-200 rounded-xl border border-gray-200 bg-white">
        {games.map((game) => (
          <li
            key={game.id}
            className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
          >
            <div>
              <p className="font-medium text-gray-900">{game.name}</p>
              <p className="text-xs text-gray-500">
                código: {game.code}
                {!game.isActive && ' · inactivo'}
              </p>
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => toggleGame(game.id, game.isActive)}
                className="text-xs text-ember-700 hover:underline"
              >
                {game.isActive ? 'Desactivar' : 'Activar'}
              </button>
              <button
                type="button"
                onClick={() => deleteGame(game.id)}
                className="text-xs text-red-600 hover:underline"
              >
                Eliminar
              </button>
            </div>
          </li>
        ))}
        {games.length === 0 && (
          <li className="px-4 py-8 text-center text-sm text-gray-500">
            Sin juegos registrados.
          </li>
        )}
      </ul>
    </div>
  );
}
