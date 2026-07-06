export interface Game {
  id: number;
  code: string;
  name: string;
  description: string | null;
  config: GameConfig | null;
  isActive: boolean;
  sortOrder: number;
}

export interface GameConfig {
  categoryId?: number;
  questionCount?: number;
}

export interface GameScore {
  id: number;
  score: number;
  details: Record<string, unknown> | null;
  playedAt: string;
}

export interface LeaderboardEntry {
  rank: number;
  studentId: number;
  studentName: string;
  bestScore: number;
  attempts: number;
}

export interface GameCompleteResult {
  score: number;
  details: Record<string, unknown>;
}
