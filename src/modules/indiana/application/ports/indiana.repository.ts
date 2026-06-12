import type { Hunt }        from '../../domain/hunt.entity';
import type { Clue }        from '../../domain/clue.entity';
import type { HuntSession } from '../../domain/session.entity';
import type { Player }      from '../../domain/player.entity';
import type { Reward }      from '../../domain/reward.entity';

export abstract class IndianaRepository {
  abstract saveHunt(hunt: Hunt): Promise<Hunt>;
  abstract findHuntById(id: string): Promise<Hunt | undefined>;
  abstract findAllHunts(): Promise<Hunt[]>;

  abstract saveClue(clue: Clue): Promise<Clue>;
  abstract findClueById(id: string): Promise<Clue | undefined>;
  abstract findCluesByHuntId(huntId: string): Promise<Clue[]>;
  abstract findAllClues(): Promise<Clue[]>;

  abstract saveSession(session: HuntSession): Promise<HuntSession>;
  abstract findSessionById(id: string): Promise<HuntSession | undefined>;
  abstract findSessionsByHuntId(huntId: string): Promise<HuntSession[]>;
  abstract findAllSessions(): Promise<HuntSession[]>;

  abstract savePlayer(player: Player): Promise<Player>;
  abstract findPlayerById(id: string): Promise<Player | undefined>;
  abstract findPlayerByEmail(email: string): Promise<Player | undefined>;
  abstract findAllPlayers(): Promise<Player[]>;

  abstract saveReward(reward: Reward): Promise<Reward>;
  abstract findRewardById(id: string): Promise<Reward | undefined>;
  abstract findRewardsByHuntId(huntId: string): Promise<Reward[]>;

  abstract getWrongAttempts(sessionId: string, clueId: string): Promise<number>;
  abstract incrementWrongAttempts(sessionId: string, clueId: string): Promise<number>;
}
