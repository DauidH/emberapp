import { useEffect, useState } from 'react';
import { apiFetch } from '../../../lib/apiClient';
import { apiUpload } from '../../../lib/apiUpload';
import type { MediaCategory, MediaContent } from '../../../types/multimedia';

export function MultimediaAdminPage() {
  const [categories, setCategories] = useState<MediaCategory[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(
    null,
  );
  const [contents, setContents] = useState<MediaContent[]>([]);
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [title, setTitle] = useState('');
  const [textEs, setTextEs] = useState('');
  const [textEmb, setTextEmb] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [audioEsFile, setAudioEsFile] = useState<File | null>(null);
  const [audioEmbFile, setAudioEmbFile] = useState<File | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadCategories = () =>
    apiFetch<{ data: MediaCategory[] }>(
      '/categories?type=multimedia&includeInactive=true',
    ).then((res) => {
      setCategories(res.data);
      if (!selectedCategoryId && res.data.length > 0) {
        setSelectedCategoryId(res.data[0].id);
      }
    });

  const loadContents = (categoryId: number) =>
    apiFetch<{ data: MediaContent[] }>(
      `/multimedia/contents?categoryId=${categoryId}&includeInactive=true`,
    ).then((res) => setContents(res.data));

  useEffect(() => {
    loadCategories().catch(console.error);
  }, []);

  useEffect(() => {
    if (selectedCategoryId) {
      loadContents(selectedCategoryId).catch(console.error);
    }
  }, [selectedCategoryId]);

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      await apiFetch('/categories', {
        method: 'POST',
        body: JSON.stringify({
          type: 'multimedia',
          name: catName,
          description: catDesc || undefined,
        }),
      });
      setCatName('');
      setCatDesc('');
      setMessage('Categoría creada');
      await loadCategories();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error');
    }
  };

  const handleCreateContent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCategoryId) return;
    setError('');
    setMessage('');
    try {
      const form = new FormData();
      form.append('categoryId', String(selectedCategoryId));
      form.append('title', title);
      if (textEs) form.append('textEs', textEs);
      if (textEmb) form.append('textEmb', textEmb);
      if (imageFile) form.append('image', imageFile);
      if (audioEsFile) form.append('audioEs', audioEsFile);
      if (audioEmbFile) form.append('audioEmb', audioEmbFile);
      await apiUpload('/multimedia/contents', form);
      setTitle('');
      setTextEs('');
      setTextEmb('');
      setImageFile(null);
      setAudioEsFile(null);
      setAudioEmbFile(null);
      setMessage('Contenido creado');
      await loadContents(selectedCategoryId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error');
    }
  };

  const deleteContent = async (id: number) => {
    if (!selectedCategoryId) return;
    if (!confirm('¿Eliminar este contenido?')) return;
    try {
      await apiFetch(`/multimedia/contents/${id}`, { method: 'DELETE' });
      await loadContents(selectedCategoryId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error');
    }
  };

  return (
    <div>
      <h1 className="mb-2 text-2xl font-bold text-ember-800">
        Administración multimedia
      </h1>
      <p className="mb-6 text-sm text-gray-500">
        Leyendas, territorios y material educativo bilingüe.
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
        onSubmit={handleCreateCategory}
        className="mb-8 rounded-xl border border-gray-200 bg-white p-6"
      >
        <h2 className="mb-4 text-lg font-semibold">Nueva categoría</h2>
        <div className="flex flex-wrap gap-3">
          <input
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
            placeholder="Nombre"
            value={catName}
            onChange={(e) => setCatName(e.target.value)}
            required
          />
          <input
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
            placeholder="Descripción (opcional)"
            value={catDesc}
            onChange={(e) => setCatDesc(e.target.value)}
          />
          <button
            type="submit"
            className="rounded-lg bg-ember-700 px-4 py-2 text-sm text-white hover:bg-ember-800"
          >
            Crear categoría
          </button>
        </div>
      </form>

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

      {selectedCategoryId && (
        <section className="rounded-xl border border-gray-200 bg-white p-6">
          <h2 className="mb-4 text-lg font-semibold">Nuevo contenido</h2>
          <form onSubmit={handleCreateContent} className="space-y-3">
            <input
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              placeholder="Título"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
            <textarea
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              placeholder="Texto en español"
              rows={4}
              value={textEs}
              onChange={(e) => setTextEs(e.target.value)}
            />
            <textarea
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              placeholder="Texto en emberá"
              rows={4}
              value={textEmb}
              onChange={(e) => setTextEmb(e.target.value)}
            />
            <div className="flex flex-wrap gap-4 text-sm">
              <label>
                Imagen{' '}
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) =>
                    setImageFile(e.target.files?.[0] ?? null)
                  }
                />
              </label>
              <label>
                Audio ES{' '}
                <input
                  type="file"
                  accept="audio/*"
                  onChange={(e) =>
                    setAudioEsFile(e.target.files?.[0] ?? null)
                  }
                />
              </label>
              <label>
                Audio Emberá{' '}
                <input
                  type="file"
                  accept="audio/*"
                  onChange={(e) =>
                    setAudioEmbFile(e.target.files?.[0] ?? null)
                  }
                />
              </label>
            </div>
            <button
              type="submit"
              className="rounded-lg bg-ember-700 px-4 py-2 text-sm text-white hover:bg-ember-800"
            >
              Crear contenido
            </button>
          </form>

          <div className="mt-6">
            <h3 className="mb-2 font-medium text-gray-800">
              Contenidos en esta categoría
            </h3>
            {contents.length === 0 ? (
              <p className="text-sm text-gray-500">Sin contenidos aún.</p>
            ) : (
              <ul className="divide-y divide-gray-100">
                {contents.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between py-3"
                  >
                    <div>
                      <span className="font-medium">{item.title}</span>
                      {!item.isActive && (
                        <span className="ml-2 text-xs text-gray-400">
                          (inactivo)
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteContent(item.id)}
                      className="text-xs text-red-600 hover:underline"
                    >
                      Eliminar
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
