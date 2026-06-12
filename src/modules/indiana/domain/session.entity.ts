// A HuntSession tracks one player's progress through a Hunt.
// Each time a player joins a hunt, a new session is created for them.

export type SessionStatus = 'active' | 'completed' | 'abandoned';

export interface HuntSession {
  id: string;
  huntId: string;
  playerId: string;
  playerName: string;
  status: SessionStatus;
  completedClueIds: string[];  // IDs of clues this player has already completed
  totalPoints: number;
  startedAt: Date;
  completedAt?: Date;
}
