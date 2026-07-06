import type { ComponentType } from 'react';
import type { GameConfig, GameCompleteResult } from '../../../types/games';

export interface GameComponentProps {
  gameId: number;
  config: GameConfig;
  onComplete: (result: GameCompleteResult) => void;
}

const registry = new Map<string, ComponentType<GameComponentProps>>();

export function registerGame(
  code: string,
  component: ComponentType<GameComponentProps>,
) {
  registry.set(code, component);
}

export function getGameComponent(code: string) {
  return registry.get(code) ?? null;
}

export function listRegisteredGameCodes() {
  return [...registry.keys()];
}
