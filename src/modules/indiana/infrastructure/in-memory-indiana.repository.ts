import { Injectable }         from '@nestjs/common';
import { IndianaRepository }  from '../application/ports/indiana.repository';
import type { Hunt }          from '../domain/hunt.entity';
import type { Clue }          from '../domain/clue.entity';
import type { HuntSession }   from '../domain/session.entity';
import type { Player }        from '../domain/player.entity';
import type { Reward }        from '../domain/reward.entity';

@Injectable()
export class InMemoryIndianaRepository extends IndianaRepository {
  private hunts:         Map<string, Hunt>        = new Map();
  private clues:         Map<string, Clue>        = new Map();
  private sessions:      Map<string, HuntSession> = new Map();
  private players:       Map<string, Player>      = new Map();
  private rewards:       Map<string, Reward>      = new Map();
  private wrongAttempts: Map<string, number>      = new Map();

  async saveHunt(hunt: Hunt): Promise<Hunt> { this.hunts.set(hunt.id, hunt); return hunt; }
  async findHuntById(id: string): Promise<Hunt | undefined> { return this.hunts.get(id); }
  async findAllHunts(): Promise<Hunt[]> { return Array.from(this.hunts.values()); }

  async saveClue(clue: Clue): Promise<Clue> { this.clues.set(clue.id, clue); return clue; }
  async findClueById(id: string): Promise<Clue | undefined> { return this.clues.get(id); }
  async findCluesByHuntId(huntId: string): Promise<Clue[]> {
    return Array.from(this.clues.values()).filter(c => c.huntId === huntId).sort((a, b) => a.order - b.order);
  }
  async findAllClues(): Promise<Clue[]> {
    return Array.from(this.clues.values()).sort((a, b) => a.order - b.order);
  }

  async saveSession(session: HuntSession): Promise<HuntSession> { this.sessions.set(session.id, session); return session; }
  async findSessionById(id: string): Promise<HuntSession | undefined> { return this.sessions.get(id); }
  async findSessionsByHuntId(huntId: string): Promise<HuntSession[]> {
    return Array.from(this.sessions.values()).filter(s => s.huntId === huntId);
  }
  async findAllSessions(): Promise<HuntSession[]> { return Array.from(this.sessions.values()); }

  async savePlayer(player: Player): Promise<Player> { this.players.set(player.id, player); return player; }
  async findPlayerById(id: string): Promise<Player | undefined> { return this.players.get(id); }
  async findPlayerByEmail(email: string): Promise<Player | undefined> {
    return Array.from(this.players.values()).find(p => p.email === email);
  }
  async findAllPlayers(): Promise<Player[]> { return Array.from(this.players.values()); }

  async saveReward(reward: Reward): Promise<Reward> { this.rewards.set(reward.id, reward); return reward; }
  async findRewardById(id: string): Promise<Reward | undefined> { return this.rewards.get(id); }
  async findRewardsByHuntId(huntId: string): Promise<Reward[]> {
    return Array.from(this.rewards.values()).filter(r => r.huntId === huntId);
  }

  async getWrongAttempts(sessionId: string, clueId: string): Promise<number> {
    return this.wrongAttempts.get(`${sessionId}:${clueId}`) ?? 0;
  }
  async incrementWrongAttempts(sessionId: string, clueId: string): Promise<number> {
    const key  = `${sessionId}:${clueId}`;
    const next = (this.wrongAttempts.get(key) ?? 0) + 1;
    this.wrongAttempts.set(key, next);
    return next;
  }
}
