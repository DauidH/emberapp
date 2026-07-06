import { useEffect, useMemo, useRef, useState } from 'react';
import { apiFetch } from '../../../../lib/apiClient';
import type { Word } from '../../../../types/dictionary';
import type { GameComponentProps } from '../../engine/GameRegistry';

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickOptions(correct: string, pool: string[], count = 4): string[] {
  const others = shuffle(pool.filter((w) => w !== correct)).slice(0, count - 1);
  return shuffle([correct, ...others]);
}

export function WordMeaningGame({ config, onComplete }: GameComponentProps) {
  const categoryId = config.categoryId;
  const questionCount = config.questionCount ?? 5;

  const [words, setWords] = useState<Word[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [index, setIndex] = useState(0);
  const correctRef = useRef(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [finished, setFinished] = useState(false);
  const [startTime] = useState(Date.now());

  const questions = useMemo(
    () => shuffle(words).slice(0, Math.min(questionCount, words.length)),
    [words, questionCount],
  );

  const allEmbTexts = useMemo(
    () => words.map((w) => w.textEmb).filter(Boolean),
    [words],
  );

  useEffect(() => {
    if (!categoryId) {
      setError('El juego no tiene categoría configurada');
      setLoading(false);
      return;
    }

    apiFetch<{ data: Word[] }>(
      `/dictionary/categories/${categoryId}/words`,
    )
      .then((res) => {
        if (res.data.length < 4) {
          setError('La categoría necesita al menos 4 palabras para jugar');
          return;
        }
        setWords(res.data);
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Error'))
      .finally(() => setLoading(false));
  }, [categoryId]);

  const current = questions[index];
  const options = current
    ? pickOptions(current.textEmb, allEmbTexts)
    : [];

  const handleAnswer = (option: string) => {
    if (revealed || !current) return;
    setSelected(option);
    setRevealed(true);
    const isCorrect = option === current.textEmb;
    if (isCorrect) {
      correctRef.current += 1;
      setCorrectCount(correctRef.current);
    }
  };

  const handleNext = () => {
    if (index + 1 >= questions.length) {
      const total = questions.length;
      const correct = correctRef.current;
      const score = total > 0 ? Math.round((correct / total) * 100) : 0;
      setFinished(true);
      onComplete({
        score,
        details: {
          correct,
          total,
          durationMs: Date.now() - startTime,
        },
      });
      return;
    }
    setIndex((i) => i + 1);
    setSelected(null);
    setRevealed(false);
  };

  if (loading) {
    return <p className="text-gray-500">Preparando juego...</p>;
  }

  if (error) {
    return <p className="text-red-600">{error}</p>;
  }

  if (finished) {
    const total = questions.length;
    return (
      <div className="rounded-xl border border-ember-200 bg-ember-50 p-8 text-center">
        <p className="text-2xl font-bold text-ember-800">¡Sesión terminada!</p>
        <p className="mt-2 text-gray-600">
          Aciertos: {correctCount} de {total}
        </p>
        <p className="mt-1 text-lg font-semibold text-ember-700">
          Puntaje: {total > 0 ? Math.round((correctCount / total) * 100) : 0}
        </p>
      </div>
    );
  }

  if (!current) {
    return <p className="text-gray-500">No hay preguntas disponibles.</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between text-sm text-gray-500">
        <span>
          Pregunta {index + 1} de {questions.length}
        </span>
        <span>Aciertos: {correctCount}</span>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-6 text-center">
        {current.imageUrl && (
          <img
            src={current.imageUrl}
            alt={current.textEs}
            className="mx-auto mb-4 h-40 rounded-lg object-cover"
          />
        )}
        <p className="text-sm text-gray-500">¿Cómo se dice en emberá?</p>
        <p className="mt-2 text-2xl font-bold text-gray-900">{current.textEs}</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {options.map((option) => {
          let style =
            'rounded-lg border px-4 py-3 text-left text-sm transition ';
          if (!revealed) {
            style +=
              'border-gray-200 bg-white hover:border-ember-400 hover:bg-ember-50';
          } else if (option === current.textEmb) {
            style += 'border-green-500 bg-green-50 text-green-800';
          } else if (option === selected) {
            style += 'border-red-400 bg-red-50 text-red-700';
          } else {
            style += 'border-gray-100 bg-gray-50 text-gray-400';
          }

          return (
            <button
              key={option}
              type="button"
              disabled={revealed}
              onClick={() => handleAnswer(option)}
              className={style}
            >
              {option}
            </button>
          );
        })}
      </div>

      {revealed && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleNext}
            className="rounded-lg bg-ember-700 px-5 py-2 text-sm font-medium text-white hover:bg-ember-800"
          >
            {index + 1 >= questions.length ? 'Ver resultado' : 'Siguiente'}
          </button>
        </div>
      )}
    </div>
  );
}
