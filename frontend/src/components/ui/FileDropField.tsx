import { useEffect, useId, useState } from 'react';

type FileKind = 'image' | 'audio';

interface FileDropFieldProps {
  label: string;
  kind: FileKind;
  file: File | null;
  onChange: (file: File | null) => void;
}

const ACCEPT: Record<FileKind, string> = {
  image: 'image/*',
  audio: 'audio/*',
};

function ImageIcon() {
  return (
    <svg
      className="h-6 w-6"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.6}
    >
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <circle cx="8.5" cy="8.5" r="1.5" />
      <path d="m21 15-5-5L5 21" />
    </svg>
  );
}

function AudioIcon() {
  return (
    <svg
      className="h-6 w-6"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.6}
    >
      <path d="M9 18V5l12-2v13" />
      <circle cx="6" cy="18" r="3" />
      <circle cx="18" cy="16" r="3" />
    </svg>
  );
}

export function FileDropField({
  label,
  kind,
  file,
  onChange,
}: FileDropFieldProps) {
  const inputId = useId();
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    if (file && kind === 'image') {
      const url = URL.createObjectURL(file);
      setPreview(url);
      return () => URL.revokeObjectURL(url);
    }
    setPreview(null);
  }, [file, kind]);

  const hasFile = Boolean(file);

  return (
    <label
      htmlFor={inputId}
      className={`group relative flex w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-5 text-center transition sm:w-44 ${
        hasFile
          ? 'border-ember-400 bg-ember-50'
          : 'border-gray-300 bg-gray-50 hover:border-ember-300 hover:bg-ember-50/50'
      }`}
    >
      {preview ? (
        <img
          src={preview}
          alt={label}
          className="h-16 w-16 rounded-lg object-cover"
        />
      ) : (
        <span
          className={`flex h-11 w-11 items-center justify-center rounded-full ${
            hasFile
              ? 'bg-ember-100 text-ember-700'
              : 'bg-white text-gray-400 group-hover:text-ember-600'
          }`}
        >
          {kind === 'image' ? <ImageIcon /> : <AudioIcon />}
        </span>
      )}

      <span className="text-sm font-medium text-gray-700">{label}</span>

      {hasFile ? (
        <span className="flex max-w-full items-center gap-1 text-xs text-ember-700">
          <svg
            className="h-3.5 w-3.5 shrink-0"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2.5}
          >
            <path d="M20 6 9 17l-5-5" />
          </svg>
          <span className="truncate">{file?.name}</span>
        </span>
      ) : (
        <span className="text-xs text-gray-400">Haz clic para subir</span>
      )}

      {hasFile && (
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            onChange(null);
          }}
          className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-white text-gray-400 shadow-sm hover:text-red-600"
          aria-label={`Quitar ${label}`}
        >
          <svg
            className="h-3 w-3"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2.5}
          >
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      )}

      <input
        id={inputId}
        type="file"
        accept={ACCEPT[kind]}
        className="hidden"
        onChange={(e) => onChange(e.target.files?.[0] ?? null)}
      />
    </label>
  );
}
