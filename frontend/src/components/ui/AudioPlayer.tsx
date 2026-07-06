interface AudioPlayerProps {
  label: string;
  url: string | null;
}

export function AudioPlayer({ label, url }: AudioPlayerProps) {
  if (!url) {
    return (
      <span className="text-xs text-gray-400">Sin audio ({label})</span>
    );
  }

  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs font-medium text-gray-500">{label}</span>
      <audio controls preload="none" className="h-8 w-full max-w-xs">
        <source src={url} />
      </audio>
    </div>
  );
}
