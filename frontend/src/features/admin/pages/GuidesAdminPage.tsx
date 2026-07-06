import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../../../lib/apiClient';
import { useAuth } from '../../auth/context/AuthContext';
import type { Guide, GuideCategory } from '../../../types/guides';

export function GuidesAdminPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin' || user?.role === 'superadmin';

  const [categories, setCategories] = useState<GuideCategory[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(
    null,
  );
  const [guides, setGuides] = useState<Guide[]>([]);
  const [catName, setCatName] = useState('');
  const [driveFolderId, setDriveFolderId] = useState('');
  const [driveSubmissionsFolderId, setDriveSubmissionsFolderId] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [syncing, setSyncing] = useState(false);

  const selectedCategory = categories.find((c) => c.id === selectedCategoryId);

  const loadCategories = () =>
    apiFetch<{ data: GuideCategory[] }>(
      '/categories?type=guide&includeInactive=true',
    ).then((res) => {
      setCategories(res.data);
      if (!selectedCategoryId && res.data.length > 0) {
        setSelectedCategoryId(res.data[0].id);
      }
    });

  const loadGuides = (categoryId: number) =>
    apiFetch<{ data: Guide[] }>(`/guides/categories/${categoryId}`).then(
      (res) => setGuides(res.data),
    );

  useEffect(() => {
    loadCategories().catch(console.error);
  }, []);

  useEffect(() => {
    if (selectedCategoryId) {
      loadGuides(selectedCategoryId).catch(console.error);
      const cat = categories.find((c) => c.id === selectedCategoryId);
      if (cat) {
        setDriveFolderId(cat.driveFolderId ?? '');
        setDriveSubmissionsFolderId(cat.driveSubmissionsFolderId ?? '');
      }
    }
  }, [selectedCategoryId, categories.length]);

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      await apiFetch('/categories', {
        method: 'POST',
        body: JSON.stringify({
          type: 'guide',
          name: catName,
        }),
      });
      setCatName('');
      setMessage('Categoría de guías creada');
      await loadCategories();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error');
    }
  };

  const handleSaveDrive = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCategoryId) return;
    setError('');
    setMessage('');
    try {
      await apiFetch(`/guides/categories/${selectedCategoryId}/drive`, {
        method: 'PATCH',
        body: JSON.stringify({
          driveFolderId: driveFolderId || undefined,
          driveSubmissionsFolderId: driveSubmissionsFolderId || undefined,
        }),
      });
      setMessage('Carpetas de Drive guardadas');
      await loadCategories();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error');
    }
  };

  const handleSync = async () => {
    if (!selectedCategoryId) return;
    setSyncing(true);
    setError('');
    setMessage('');
    try {
      const res = await apiFetch<{
        data: { created: number; updated: number; deactivated: number; total: number };
      }>('/guides/sync', {
        method: 'POST',
        body: JSON.stringify({ categoryId: selectedCategoryId }),
      });
      setMessage(
        `Sincronización: ${res.data.created} nuevas, ${res.data.updated} actualizadas, ${res.data.deactivated} desactivadas`,
      );
      await loadGuides(selectedCategoryId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al sincronizar');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div>
      <h1 className="mb-2 text-2xl font-bold text-ember-800">
        Administración de guías
      </h1>
      <p className="mb-6 text-gray-600">
        Configura categorías, carpetas de Google Drive y sincroniza el material.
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

      {isAdmin && (
        <form
          onSubmit={handleCreateCategory}
          className="mb-8 rounded-lg border border-gray-200 bg-white p-4"
        >
          <h2 className="mb-3 font-semibold text-gray-800">Nueva categoría</h2>
          <div className="flex flex-wrap gap-3">
            <input
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="Nombre de la categoría"
              className="rounded border border-gray-300 px-3 py-2 text-sm"
              required
            />
            <button
              type="submit"
              className="rounded-lg bg-ember-700 px-4 py-2 text-sm text-white hover:bg-ember-800"
            >
              Crear
            </button>
          </div>
        </form>
      )}

      <div className="mb-6 flex flex-wrap gap-2">
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setSelectedCategoryId(cat.id)}
            className={`rounded-lg px-3 py-1.5 text-sm ${
              selectedCategoryId === cat.id
                ? 'bg-ember-700 text-white'
                : 'border border-gray-300 text-gray-700 hover:bg-gray-50'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {selectedCategory && (
        <>
          <form
            onSubmit={handleSaveDrive}
            className="mb-6 rounded-lg border border-gray-200 bg-white p-4"
          >
            <h2 className="mb-3 font-semibold text-gray-800">
              Carpetas de Drive — {selectedCategory.name}
            </h2>
            <div className="grid gap-3 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-gray-500">
                  ID carpeta guías (A)
                </label>
                <input
                  value={driveFolderId}
                  onChange={(e) => setDriveFolderId(e.target.value)}
                  className="w-full rounded border border-gray-300 px-3 py-2 text-sm"
                  placeholder="ID de carpeta en Google Drive"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-gray-500">
                  ID carpeta entregas (B)
                </label>
                <input
                  value={driveSubmissionsFolderId}
                  onChange={(e) => setDriveSubmissionsFolderId(e.target.value)}
                  className="w-full rounded border border-gray-300 px-3 py-2 text-sm"
                  placeholder="ID de carpeta de respuestas"
                />
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-3">
              <button
                type="submit"
                className="rounded-lg border border-ember-700 px-4 py-2 text-sm text-ember-800 hover:bg-ember-50"
              >
                Guardar carpetas
              </button>
              <button
                type="button"
                onClick={handleSync}
                disabled={syncing || !driveFolderId}
                className="rounded-lg bg-ember-700 px-4 py-2 text-sm text-white hover:bg-ember-800 disabled:opacity-50"
              >
                {syncing ? 'Sincronizando...' : 'Sincronizar desde Drive'}
              </button>
            </div>
          </form>

          <div className="rounded-lg border border-gray-200 bg-white">
            <div className="border-b border-gray-200 px-4 py-3">
              <h2 className="font-semibold text-gray-800">
                Guías ({guides.length})
              </h2>
            </div>
            <ul className="divide-y divide-gray-200">
              {guides.map((guide) => (
                <li
                  key={guide.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                >
                  <div>
                    <p className="font-medium text-gray-900">{guide.title}</p>
                    <p className="text-sm text-gray-500">{guide.fileName}</p>
                  </div>
                  <Link
                    to={`/admin/guides/${guide.id}/submissions`}
                    className="text-sm text-ember-700 hover:underline"
                  >
                    Ver entregas →
                  </Link>
                </li>
              ))}
              {guides.length === 0 && (
                <li className="px-4 py-6 text-center text-sm text-gray-500">
                  Sin guías. Configura la carpeta A y sincroniza.
                </li>
              )}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}
