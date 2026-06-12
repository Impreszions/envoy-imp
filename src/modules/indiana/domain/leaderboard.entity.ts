// A LeaderboardEntry represents one player's ranked score for a hunt.
// The leaderboard is calculated on-the-fly from all sessions for a given hunt.

export interface LeaderboardEntry {
  rank: number;
  playerId: string;
  playerName: string;
  totalPoints: number;
  completedClues: number;
  sessionId: string;
}
