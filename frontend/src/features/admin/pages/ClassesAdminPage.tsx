import { useEffect, useState } from 'react';
import { apiFetch } from '../../../lib/apiClient';
import { useAuth } from '../../auth/context/AuthContext';
import type {
  ClassRoom,
  ClassStudent,
  GuideCategory,
  AppUser,
} from '../../../types/guides';

export function ClassesAdminPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin' || user?.role === 'superadmin';

  const [classes, setClasses] = useState<ClassRoom[]>([]);
  const [categories, setCategories] = useState<GuideCategory[]>([]);
  const [teachers, setTeachers] = useState<AppUser[]>([]);
  const [students, setStudents] = useState<AppUser[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<number | null>(null);
  const [classStudents, setClassStudents] = useState<ClassStudent[]>([]);
  const [selectedStudentIds, setSelectedStudentIds] = useState<number[]>([]);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [guideCategoryId, setGuideCategoryId] = useState('');
  const [teacherId, setTeacherId] = useState('');

  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadClasses = () =>
    apiFetch<{ data: ClassRoom[] }>('/classes').then((res) => {
      setClasses(res.data);
      if (!selectedClassId && res.data.length > 0) {
        setSelectedClassId(res.data[0].id);
      }
    });

  const loadCategories = () =>
    apiFetch<{ data: GuideCategory[] }>('/categories?type=guide').then((res) =>
      setCategories(res.data),
    );

  const loadTeachers = () => {
    if (!isAdmin) return Promise.resolve();
    return apiFetch<{ data: AppUser[] }>('/users?limit=100').then((res) =>
      setTeachers(res.data.filter((u) => u.role === 'teacher')),
    );
  };

  const loadStudents = () =>
    apiFetch<{ data: AppUser[] }>('/users/students?limit=200').then((res) =>
      setStudents(res.data),
    );

  const loadClassStudents = (classId: number) =>
    apiFetch<{ data: ClassStudent[] }>(`/classes/${classId}/students`).then(
      (res) => setClassStudents(res.data),
    );

  useEffect(() => {
    Promise.all([loadClasses(), loadCategories(), loadTeachers(), loadStudents()]).catch(
      console.error,
    );
  }, []);

  useEffect(() => {
    if (selectedClassId) {
      loadClassStudents(selectedClassId).catch(console.error);
    }
  }, [selectedClassId]);

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      const body: Record<string, unknown> = {
        name,
        description: description || undefined,
        guideCategoryId: guideCategoryId ? Number(guideCategoryId) : undefined,
      };
      if (isAdmin) {
        body.teacherId = Number(teacherId);
      }
      await apiFetch('/classes', {
        method: 'POST',
        body: JSON.stringify(body),
      });
      setName('');
      setDescription('');
      setGuideCategoryId('');
      setTeacherId('');
      setMessage('Clase creada');
      await loadClasses();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error');
    }
  };

  const handleAssignStudents = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClassId || selectedStudentIds.length === 0) return;
    setError('');
    setMessage('');
    try {
      await apiFetch(`/classes/${selectedClassId}/students`, {
        method: 'POST',
        body: JSON.stringify({ studentIds: selectedStudentIds }),
      });
      setSelectedStudentIds([]);
      setMessage('Estudiantes asignados');
      await Promise.all([loadClasses(), loadClassStudents(selectedClassId)]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error');
    }
  };

  const handleRemoveStudent = async (studentId: number) => {
    if (!selectedClassId) return;
    try {
      await apiFetch(`/classes/${selectedClassId}/students/${studentId}`, {
        method: 'DELETE',
      });
      await Promise.all([loadClasses(), loadClassStudents(selectedClassId)]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error');
    }
  };

  const toggleStudent = (id: number) => {
    setSelectedStudentIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  return (
    <div>
      <h1 className="mb-2 text-2xl font-bold text-ember-800">Clases</h1>
      <p className="mb-6 text-gray-600">
        Crea clases, asigna categorías de guías y estudiantes.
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
        onSubmit={handleCreateClass}
        className="mb-8 rounded-lg border border-gray-200 bg-white p-4"
      >
        <h2 className="mb-3 font-semibold text-gray-800">Nueva clase</h2>
        <div className="grid gap-3 md:grid-cols-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nombre de la clase"
            className="rounded border border-gray-300 px-3 py-2 text-sm"
            required
          />
          <select
            value={guideCategoryId}
            onChange={(e) => setGuideCategoryId(e.target.value)}
            className="rounded border border-gray-300 px-3 py-2 text-sm"
          >
            <option value="">Sin categoría de guías</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          {isAdmin && (
            <select
              value={teacherId}
              onChange={(e) => setTeacherId(e.target.value)}
              className="rounded border border-gray-300 px-3 py-2 text-sm"
              required
            >
              <option value="">Docente responsable</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.email})
                </option>
              ))}
            </select>
          )}
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Descripción (opcional)"
            className="rounded border border-gray-300 px-3 py-2 text-sm md:col-span-2"
          />
        </div>
        <button
          type="submit"
          className="mt-3 rounded-lg bg-ember-700 px-4 py-2 text-sm text-white hover:bg-ember-800"
        >
          Crear clase
        </button>
      </form>

      <div className="mb-4 flex flex-wrap gap-2">
        {classes.map((cls) => (
          <button
            key={cls.id}
            type="button"
            onClick={() => setSelectedClassId(cls.id)}
            className={`rounded-lg px-3 py-1.5 text-sm ${
              selectedClassId === cls.id
                ? 'bg-ember-700 text-white'
                : 'border border-gray-300 text-gray-700 hover:bg-gray-50'
            }`}
          >
            {cls.name} ({cls.studentCount})
          </button>
        ))}
      </div>

      {selectedClassId && (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-lg border border-gray-200 bg-white p-4">
            <h2 className="mb-3 font-semibold text-gray-800">
              Estudiantes en la clase
            </h2>
            <ul className="divide-y divide-gray-100">
              {classStudents.map((s) => (
                <li
                  key={s.id}
                  className="flex items-center justify-between py-2 text-sm"
                >
                  <span>
                    {s.name} <span className="text-gray-500">({s.email})</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveStudent(s.id)}
                    className="text-red-600 hover:underline"
                  >
                    Quitar
                  </button>
                </li>
              ))}
              {classStudents.length === 0 && (
                <li className="py-4 text-center text-gray-500">
                  Sin estudiantes
                </li>
              )}
            </ul>
          </section>

          <section className="rounded-lg border border-gray-200 bg-white p-4">
            <h2 className="mb-3 font-semibold text-gray-800">
              Asignar estudiantes
            </h2>
            <form onSubmit={handleAssignStudents}>
              <div className="mb-3 max-h-48 overflow-y-auto rounded border border-gray-200 p-2">
                {students.map((s) => (
                  <label
                    key={s.id}
                    className="flex cursor-pointer items-center gap-2 py-1 text-sm"
                  >
                    <input
                      type="checkbox"
                      checked={selectedStudentIds.includes(s.id)}
                      onChange={() => toggleStudent(s.id)}
                    />
                    {s.name} ({s.email})
                  </label>
                ))}
              </div>
              <button
                type="submit"
                disabled={selectedStudentIds.length === 0}
                className="rounded-lg bg-ember-700 px-4 py-2 text-sm text-white hover:bg-ember-800 disabled:opacity-50"
              >
                Asignar seleccionados
              </button>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}