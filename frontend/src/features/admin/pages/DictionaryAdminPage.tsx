import { useEffect, useRef, useState } from 'react';
import { apiFetch } from '../../../lib/apiClient';
import { apiUpload, apiPatchForm } from '../../../lib/apiUpload';
import { FileDropField } from '../../../components/ui/FileDropField';
import { AudioPlayer } from '../../../components/ui/AudioPlayer';
import type { Category, Word } from '../../../types/dictionary';

// Caracteres especiales del alfabeto emberá chamí (vocales nasales y la d implosiva).
const EMBERA_CHARS = [
  'ã',
  'ẽ',
  'ĩ',
  'õ',
  'ũ',
  'ɗ',
  'Ã',
  'Ẽ',
  'Ĩ',
  'Õ',
  'Ũ',
  'Ɗ',
];

export function DictionaryAdminPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(
    null,
  );
  const [words, setWords] = useState<Word[]>([]);
  const [catName, setCatName] = useState('');
  const [catNameEmb, setCatNameEmb] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [wordEs, setWordEs] = useState('');
  const [wordEmb, setWordEmb] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [audioEsFile, setAudioEsFile] = useState<File | null>(null);
  const [audioEmbFile, setAudioEmbFile] = useState<File | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [editingCategoryId, setEditingCategoryId] = useState<number | null>(
    null,
  );
  const [editName, setEditName] = useState('');
  const [editNameEmb, setEditNameEmb] = useState('');
  const [editDesc, setEditDesc] = useState('');

  // Edición de palabras
  const [editingWordId, setEditingWordId] = useState<number | null>(null);
  const [editWordEs, setEditWordEs] = useState('');
  const [editWordEmb, setEditWordEmb] = useState('');
  const [editWordImage, setEditWordImage] = useState<File | null>(null);
  const [editWordAudioEs, setEditWordAudioEs] = useState<File | null>(null);
  const [editWordAudioEmb, setEditWordAudioEmb] = useState<File | null>(null);
  const [savingWord, setSavingWord] = useState(false);
  const editEmbInputRef = useRef<HTMLInputElement>(null);

  const selectedCategory = categories.find((c) => c.id === selectedCategoryId);

  const insertEmberaChar = (ch: string) => {
    const el = editEmbInputRef.current;
    if (!el) {
      setEditWordEmb((v) => v + ch);
      return;
    }
    const start = el.selectionStart ?? editWordEmb.length;
    const end = el.selectionEnd ?? editWordEmb.length;
    const next = editWordEmb.slice(0, start) + ch + editWordEmb.slice(end);
    setEditWordEmb(next);
    requestAnimationFrame(() => {
      el.focus();
      const pos = start + ch.length;
      el.setSelectionRange(pos, pos);
    });
  };

  const loadCategories = () =>
    apiFetch<{ data: Category[] }>(
      '/categories?type=dictionary&includeInactive=true',
    ).then((res) => {
      setCategories(res.data);
      if (!selectedCategoryId && res.data.length > 0) {
        setSelectedCategoryId(res.data[0].id);
      }
    });

  const loadWords = (categoryId: number) =>
    apiFetch<{ data: Word[] }>(
      `/dictionary/categories/${categoryId}/words?includeInactive=true`,
    ).then((res) => setWords(res.data));

  useEffect(() => {
    loadCategories().catch(console.error);
  }, []);

  useEffect(() => {
    if (selectedCategoryId) {
      loadWords(selectedCategoryId).catch(console.error);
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
          type: 'dictionary',
          name: catName,
          nameEmb: catNameEmb || undefined,
          description: catDesc || undefined,
        }),
      });
      setCatName('');
      setCatNameEmb('');
      setCatDesc('');
      setMessage('Categoría creada');
      await loadCategories();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error');
    }
  };

  const handleCreateWord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCategoryId) return;
    setError('');
    setMessage('');
    try {
      const form = new FormData();
      form.append('categoryId', String(selectedCategoryId));
      form.append('textEs', wordEs);
      form.append('textEmb', wordEmb);
      if (imageFile) form.append('image', imageFile);
      if (audioEsFile) form.append('audioEs', audioEsFile);
      if (audioEmbFile) form.append('audioEmb', audioEmbFile);

      await apiUpload('/dictionary/words', form);
      setWordEs('');
      setWordEmb('');
      setImageFile(null);
      setAudioEsFile(null);
      setAudioEmbFile(null);
      setMessage('Palabra creada');
      await loadWords(selectedCategoryId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error');
    }
  };

  const toggleCategory = async (id: number) => {
    await apiFetch(`/categories/${id}/toggle`, { method: 'PATCH' });
    await loadCategories();
  };

  const startEditCategory = (cat: Category) => {
    setEditingCategoryId(cat.id);
    setEditName(cat.name);
    setEditNameEmb(cat.nameEmb ?? '');
    setEditDesc(cat.description ?? '');
    setError('');
    setMessage('');
  };

  const cancelEditCategory = () => {
    setEditingCategoryId(null);
    setEditName('');
    setEditNameEmb('');
    setEditDesc('');
  };

  const handleUpdateCategory = async (id: number) => {
    setError('');
    setMessage('');
    try {
      await apiFetch(`/categories/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name: editName,
          nameEmb: editNameEmb || null,
          description: editDesc || null,
        }),
      });
      cancelEditCategory();
      setMessage('Categoría actualizada');
      await loadCategories();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error');
    }
  };

  const deleteCategory = async (id: number) => {
    if (
      !confirm(
        '¿Eliminar esta categoría? Se ocultará junto con sus palabras.',
      )
    ) {
      return;
    }
    setError('');
    setMessage('');
    try {
      await apiFetch(`/categories/${id}`, { method: 'DELETE' });
      if (selectedCategoryId === id) {
        setSelectedCategoryId(null);
      }
      setMessage('Categoría eliminada');
      await loadCategories();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error');
    }
  };

  const deleteWord = async (id: number) => {
    if (!selectedCategoryId) return;
    if (!confirm('¿Eliminar esta palabra?')) return;
    await apiFetch(`/dictionary/words/${id}`, { method: 'DELETE' });
    await loadWords(selectedCategoryId);
  };

  const startEditWord = (w: Word) => {
    setEditingWordId(w.id);
    setEditWordEs(w.textEs);
    setEditWordEmb(w.textEmb);
    setEditWordImage(null);
    setEditWordAudioEs(null);
    setEditWordAudioEmb(null);
    setError('');
    setMessage('');
  };

  const cancelEditWord = () => {
    setEditingWordId(null);
    setEditWordEs('');
    setEditWordEmb('');
    setEditWordImage(null);
    setEditWordAudioEs(null);
    setEditWordAudioEmb(null);
  };

  const handleUpdateWord = async (id: number) => {
    if (!selectedCategoryId) return;
    if (!editWordEs.trim() && !editWordEmb.trim()) {
      setError('La palabra necesita al menos un texto (español o emberá).');
      return;
    }
    setSavingWord(true);
    setError('');
    setMessage('');
    try {
      const form = new FormData();
      if (editWordEs.trim()) form.append('textEs', editWordEs.trim());
      if (editWordEmb.trim()) form.append('textEmb', editWordEmb.trim());
      if (editWordImage) form.append('image', editWordImage);
      if (editWordAudioEs) form.append('audioEs', editWordAudioEs);
      if (editWordAudioEmb) form.append('audioEmb', editWordAudioEmb);

      await apiPatchForm(`/dictionary/words/${id}`, form);
      cancelEditWord();
      setMessage('Palabra actualizada');
      await loadWords(selectedCategoryId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error');
    } finally {
      setSavingWord(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-ember-800">
          Administrar diccionario
        </h1>
        <p className="text-sm text-gray-500">
          Crea categorías y palabras con imagen y audios.
        </p>
      </div>

      {message && (
        <p className="rounded-lg bg-green-50 px-4 py-2 text-sm text-green-700">
          {message}
        </p>
      )}
      {error && (
        <p className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <section className="rounded-xl border border-gray-200 bg-white p-6">
        <h2 className="mb-4 text-lg font-semibold">Nueva categoría</h2>
        <form onSubmit={handleCreateCategory} className="flex flex-wrap gap-3">
          <input
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
            placeholder="Nombre en español (ej. Animales)"
            value={catName}
            onChange={(e) => setCatName(e.target.value)}
            required
          />
          <input
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
            placeholder="Nombre en emberá"
            value={catNameEmb}
            onChange={(e) => setCatNameEmb(e.target.value)}
            required
          />
          <input
            className="min-w-[200px] flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm"
            placeholder="Descripción opcional"
            value={catDesc}
            onChange={(e) => setCatDesc(e.target.value)}
          />
          <button
            type="submit"
            className="rounded-lg bg-ember-700 px-4 py-2 text-sm text-white hover:bg-ember-800"
          >
            Crear categoría
          </button>
        </form>

        <ul className="mt-4 space-y-2">
          {categories.map((cat) => (
            <li
              key={cat.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-100 px-3 py-2"
            >
              {editingCategoryId === cat.id ? (
                <div className="flex flex-1 flex-wrap items-center gap-2">
                  <input
                    className="rounded-lg border border-gray-300 px-2 py-1 text-sm"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    placeholder="Nombre en español"
                  />
                  <input
                    className="rounded-lg border border-gray-300 px-2 py-1 text-sm"
                    value={editNameEmb}
                    onChange={(e) => setEditNameEmb(e.target.value)}
                    placeholder="Nombre en emberá"
                  />
                  <input
                    className="min-w-[180px] flex-1 rounded-lg border border-gray-300 px-2 py-1 text-sm"
                    value={editDesc}
                    onChange={(e) => setEditDesc(e.target.value)}
                    placeholder="Descripción opcional"
                  />
                  <button
                    type="button"
                    onClick={() => handleUpdateCategory(cat.id)}
                    className="rounded-lg bg-ember-700 px-3 py-1 text-xs text-white hover:bg-ember-800"
                  >
                    Guardar
                  </button>
                  <button
                    type="button"
                    onClick={cancelEditCategory}
                    className="text-xs text-gray-500 hover:underline"
                  >
                    Cancelar
                  </button>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setSelectedCategoryId(cat.id)}
                    className={`text-left text-sm ${
                      selectedCategoryId === cat.id
                        ? 'font-semibold text-ember-800'
                        : 'text-gray-700'
                    }`}
                  >
                    {cat.name}
                    {cat.nameEmb && (
                      <span className="ml-2 text-ember-700">· {cat.nameEmb}</span>
                    )}
                    {!cat.isActive && (
                      <span className="ml-2 text-xs text-gray-400">
                        (inactiva)
                      </span>
                    )}
                  </button>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => startEditCategory(cat)}
                      className="text-xs text-ember-700 hover:underline"
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleCategory(cat.id)}
                      className="text-xs text-ember-700 hover:underline"
                    >
                      {cat.isActive ? 'Desactivar' : 'Activar'}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteCategory(cat.id)}
                      className="text-xs text-red-600 hover:underline"
                    >
                      Eliminar
                    </button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      </section>

      {selectedCategoryId && (
        <section className="rounded-xl border border-gray-200 bg-white p-6">
          <h2 className="mb-1 text-lg font-semibold">
            Nueva palabra
            {selectedCategory && (
              <span className="ml-2 text-sm font-normal text-gray-500">
                en{' '}
                <span className="font-medium text-ember-700">
                  {selectedCategory.name}
                </span>
              </span>
            )}
          </h2>
          <p className="mb-4 text-xs text-gray-400">
            Selecciona otra categoría arriba para añadir o editar sus palabras.
          </p>
          <form onSubmit={handleCreateWord} className="space-y-3">
            <div className="flex flex-wrap gap-3">
              <input
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
                placeholder="Español"
                value={wordEs}
                onChange={(e) => setWordEs(e.target.value)}
                required
              />
              <input
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
                placeholder="Emberá"
                value={wordEmb}
                onChange={(e) => setWordEmb(e.target.value)}
                required
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <FileDropField
                label="Imagen"
                kind="image"
                file={imageFile}
                onChange={setImageFile}
              />
              <FileDropField
                label="Audio ES"
                kind="audio"
                file={audioEsFile}
                onChange={setAudioEsFile}
              />
              <FileDropField
                label="Audio Emberá"
                kind="audio"
                file={audioEmbFile}
                onChange={setAudioEmbFile}
              />
            </div>
            <button
              type="submit"
              className="rounded-lg bg-ember-700 px-4 py-2 text-sm text-white hover:bg-ember-800"
            >
              Crear palabra
            </button>
          </form>

          <div className="mt-6">
            <h3 className="mb-2 font-medium text-gray-800">
              Palabras en esta categoría
              <span className="ml-2 text-sm font-normal text-gray-400">
                ({words.length})
              </span>
            </h3>
            {words.length === 0 ? (
              <p className="text-sm text-gray-500">Sin palabras aún.</p>
            ) : (
              <ul className="divide-y divide-gray-100">
                {words.map((w) =>
                  editingWordId === w.id ? (
                    <li key={w.id} className="space-y-3 py-4">
                      <div className="flex flex-wrap gap-3">
                        <label className="flex flex-col gap-1 text-xs text-gray-500">
                          Español
                          <input
                            className="rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900"
                            placeholder="Texto en español"
                            value={editWordEs}
                            onChange={(e) => setEditWordEs(e.target.value)}
                          />
                        </label>
                        <label className="flex flex-col gap-1 text-xs text-gray-500">
                          Emberá
                          <input
                            ref={editEmbInputRef}
                            className="rounded-lg border border-gray-300 px-3 py-2 text-sm text-ember-700"
                            placeholder="Texto en emberá"
                            value={editWordEmb}
                            onChange={(e) => setEditWordEmb(e.target.value)}
                          />
                        </label>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="mr-1 text-xs text-gray-400">
                          Teclado emberá:
                        </span>
                        {EMBERA_CHARS.map((ch) => (
                          <button
                            key={ch}
                            type="button"
                            onClick={() => insertEmberaChar(ch)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 bg-gray-50 text-sm text-ember-700 transition hover:border-ember-300 hover:bg-ember-50"
                            title={`Insertar ${ch}`}
                          >
                            {ch}
                          </button>
                        ))}
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <div className="space-y-1">
                          {w.imageUrl && !editWordImage && (
                            <img
                              src={w.imageUrl}
                              alt={w.textEs || w.textEmb}
                              className="h-16 w-16 rounded-lg object-cover"
                            />
                          )}
                          <FileDropField
                            label={w.imageUrl ? 'Cambiar imagen' : 'Imagen'}
                            kind="image"
                            file={editWordImage}
                            onChange={setEditWordImage}
                          />
                        </div>
                        <div className="space-y-1">
                          {w.audioEsUrl && !editWordAudioEs && (
                            <AudioPlayer label="Actual ES" url={w.audioEsUrl} />
                          )}
                          <FileDropField
                            label={w.audioEsUrl ? 'Cambiar audio ES' : 'Audio ES'}
                            kind="audio"
                            file={editWordAudioEs}
                            onChange={setEditWordAudioEs}
                          />
                        </div>
                        <div className="space-y-1">
                          {w.audioEmbUrl && !editWordAudioEmb && (
                            <AudioPlayer
                              label="Actual Emberá"
                              url={w.audioEmbUrl}
                            />
                          )}
                          <FileDropField
                            label={
                              w.audioEmbUrl ? 'Cambiar audio Emberá' : 'Audio Emberá'
                            }
                            kind="audio"
                            file={editWordAudioEmb}
                            onChange={setEditWordAudioEmb}
                          />
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          disabled={savingWord}
                          onClick={() => handleUpdateWord(w.id)}
                          className="rounded-lg bg-ember-700 px-4 py-2 text-sm text-white hover:bg-ember-800 disabled:opacity-50"
                        >
                          {savingWord ? 'Guardando...' : 'Guardar'}
                        </button>
                        <button
                          type="button"
                          onClick={cancelEditWord}
                          className="text-sm text-gray-500 hover:underline"
                        >
                          Cancelar
                        </button>
                      </div>
                    </li>
                  ) : (
                    <li
                      key={w.id}
                      className="flex items-center justify-between gap-3 py-3"
                    >
                      <div className="flex items-center gap-3">
                        {w.imageUrl && (
                          <img
                            src={w.imageUrl}
                            alt={w.textEs || w.textEmb}
                            className="h-12 w-12 shrink-0 rounded-lg object-cover"
                          />
                        )}
                        <div>
                          <div className="flex flex-wrap items-center gap-x-2">
                            {w.textEs ? (
                              <span className="font-medium">{w.textEs}</span>
                            ) : (
                              <span className="text-sm italic text-amber-600">
                                (falta español)
                              </span>
                            )}
                            <span className="text-gray-300">·</span>
                            <span className="text-ember-700">{w.textEmb}</span>
                            {!w.isActive && (
                              <span className="text-xs text-gray-400">
                                (inactiva)
                              </span>
                            )}
                          </div>
                          <div className="mt-1 flex gap-2 text-[11px] text-gray-400">
                            <span className={w.audioEsUrl ? 'text-ember-600' : ''}>
                              {w.audioEsUrl ? '♪ ES' : '— ES'}
                            </span>
                            <span
                              className={w.audioEmbUrl ? 'text-ember-600' : ''}
                            >
                              {w.audioEmbUrl ? '♪ Emberá' : '— Emberá'}
                            </span>
                            <span className={w.imageUrl ? 'text-ember-600' : ''}>
                              {w.imageUrl ? '🖼 imagen' : '— imagen'}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        <button
                          type="button"
                          onClick={() => startEditWord(w)}
                          className="text-xs text-ember-700 hover:underline"
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteWord(w.id)}
                          className="text-xs text-red-600 hover:underline"
                        >
                          Eliminar
                        </button>
                      </div>
                    </li>
                  ),
                )}
              </ul>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
