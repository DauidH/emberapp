import { getGameComponent } from './GameRegistry';
import type { GameConfig } from '../../../types/games';

interface GameContainerProps {
  gameId: number;
  code: string;
  config: GameConfig | null;
  onComplete: (score: number, details: Record<string, unknown>) => void;
}

export function GameContainer({
  gameId,
  code,
  config,
  onComplete,
}: GameContainerProps) {
  const Component = getGameComponent(code);

  if (!Component) {
    return (
      <div className="rounded-xl border border-dashed border-gray-300 p-8 text-center text-gray-500">
        El juego <strong>{code}</strong> aún no está implementado en el cliente.
      </div>
    );
  }

  return (
    <Component
      gameId={gameId}
      config={config ?? {}}
      onComplete={({ score, details }) => onComplete(score, details)}
    />
  );
}
