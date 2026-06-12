import { Injectable }            from '@nestjs/common';
import type { LeaderboardEntry } from '../domain/leaderboard.entity';
import { IndianaRepository }     from './ports/indiana.repository';

@Injectable()
export class ViewLeaderboardService {
  constructor(private readonly repo: IndianaRepository) {}

  async execute(huntId: string): Promise<LeaderboardEntry[]> {
    const hunt = await this.repo.findHuntById(huntId);
    if (!hunt) throw new Error(`Hunt not found: ${huntId}`);

    const sessions = await this.repo.findSessionsByHuntId(huntId);

    const sorted = sessions
      .filter((s) => s.status !== 'abandoned')
      .sort((a, b) => {
        if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
        return b.completedClueIds.length - a.completedClueIds.length;
      });

    return sorted.map((session, index) => ({
      rank:           index + 1,
      playerId:       session.playerId,
      playerName:     session.playerName,
      totalPoints:    session.totalPoints,
      completedClues: session.completedClueIds.length,
      sessionId:      session.id,
    }));
  }
}
