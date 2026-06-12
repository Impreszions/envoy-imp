import { Injectable, Inject } from '@nestjs/common';
import { drizzle }            from 'drizzle-orm/postgres-js';
import { eq, and, sql }       from 'drizzle-orm';
import postgres                from 'postgres';
import { POSTGRES_CLIENT }    from '../../../shared/database/database.module';
import { IndianaRepository }  from '../application/ports/indiana.repository';
import * as schema            from './schema';
import type { Hunt }          from '../domain/hunt.entity';
import type { Clue }          from '../domain/clue.entity';
import type { HuntSession }   from '../domain/session.entity';
import type { Player }        from '../domain/player.entity';
import type { Reward }        from '../domain/reward.entity';

type DB = ReturnType<typeof drizzle<typeof schema>>;

@Injectable()
export class DrizzleIndianaRepository extends IndianaRepository {
  private readonly db: DB;

  constructor(@Inject(POSTGRES_CLIENT) client: postgres.Sql) {
    super();
    this.db = drizzle(client, { schema });
  }

  // ── Hunt ─────────────────────────────────────────────────────

  async saveHunt(hunt: Hunt): Promise<Hunt> {
    await this.db
      .insert(schema.hunts)
      .values(hunt)
      .onConflictDoUpdate({ target: schema.hunts.id, set: hunt });
    return hunt;
  }

  async findHuntById(id: string): Promise<Hunt | undefined> {
    const [row] = await this.db
      .select()
      .from(schema.hunts)
      .where(eq(schema.hunts.id, id))
      .limit(1);
    return row as Hunt | undefined;
  }

  async findAllHunts(): Promise<Hunt[]> {
    const rows = await this.db.select().from(schema.hunts);
    return rows as Hunt[];
  }

  // ── Clue ─────────────────────────────────────────────────────

  async saveClue(clue: Clue): Promise<Clue> {
    await this.db
      .insert(schema.clues)
      .values(clue)
      .onConflictDoUpdate({ target: schema.clues.id, set: clue });
    return clue;
  }

  async findClueById(id: string): Promise<Clue | undefined> {
    const [row] = await this.db
      .select()
      .from(schema.clues)
      .where(eq(schema.clues.id, id))
      .limit(1);
    return row as Clue | undefined;
  }

  async findCluesByHuntId(huntId: string): Promise<Clue[]> {
    const rows = await this.db
      .select()
      .from(schema.clues)
      .where(eq(schema.clues.huntId, huntId))
      .orderBy(schema.clues.order);
    return rows as Clue[];
  }

  async findAllClues(): Promise<Clue[]> {
    const rows = await this.db
      .select()
      .from(schema.clues)
      .orderBy(schema.clues.order);
    return rows as Clue[];
  }

  // ── Session ───────────────────────────────────────────────────

  async saveSession(session: HuntSession): Promise<HuntSession> {
    await this.db
      .insert(schema.huntSessions)
      .values(session)
      .onConflictDoUpdate({ target: schema.huntSessions.id, set: session });
    return session;
  }

  async findSessionById(id: string): Promise<HuntSession | undefined> {
    const [row] = await this.db
      .select()
      .from(schema.huntSessions)
      .where(eq(schema.huntSessions.id, id))
      .limit(1);
    if (!row) return undefined;
    return { ...row, completedClueIds: (row.completedClueIds as string[]) ?? [] } as HuntSession;
  }

  async findSessionsByHuntId(huntId: string): Promise<HuntSession[]> {
    const rows = await this.db
      .select()
      .from(schema.huntSessions)
      .where(eq(schema.huntSessions.huntId, huntId));
    return rows.map(r => ({ ...r, completedClueIds: (r.completedClueIds as string[]) ?? [] })) as HuntSession[];
  }

  async findAllSessions(): Promise<HuntSession[]> {
    const rows = await this.db.select().from(schema.huntSessions);
    return rows.map(r => ({ ...r, completedClueIds: (r.completedClueIds as string[]) ?? [] })) as HuntSession[];
  }

  // ── Player ────────────────────────────────────────────────────

  async savePlayer(player: Player): Promise<Player> {
    await this.db
      .insert(schema.players)
      .values(player)
      .onConflictDoUpdate({ target: schema.players.id, set: player });
    return player;
  }

  async findPlayerById(id: string): Promise<Player | undefined> {
    const [row] = await this.db
      .select()
      .from(schema.players)
      .where(eq(schema.players.id, id))
      .limit(1);
    return row as Player | undefined;
  }

  async findPlayerByEmail(email: string): Promise<Player | undefined> {
    const [row] = await this.db
      .select()
      .from(schema.players)
      .where(eq(schema.players.email, email))
      .limit(1);
    return row as Player | undefined;
  }

  async findAllPlayers(): Promise<Player[]> {
    const rows = await this.db.select().from(schema.players);
    return rows as Player[];
  }

  // ── Reward ────────────────────────────────────────────────────

  async saveReward(reward: Reward): Promise<Reward> {
    await this.db
      .insert(schema.rewards)
      .values(reward)
      .onConflictDoUpdate({ target: schema.rewards.id, set: reward });
    return reward;
  }

  async findRewardById(id: string): Promise<Reward | undefined> {
    const [row] = await this.db
      .select()
      .from(schema.rewards)
      .where(eq(schema.rewards.id, id))
      .limit(1);
    if (!row) return undefined;
    return { ...row, claimedBySessionIds: (row.claimedBySessionIds as string[]) ?? [] } as Reward;
  }

  async findRewardsByHuntId(huntId: string): Promise<Reward[]> {
    const rows = await this.db
      .select()
      .from(schema.rewards)
      .where(eq(schema.rewards.huntId, huntId));
    return rows.map(r => ({ ...r, claimedBySessionIds: (r.claimedBySessionIds as string[]) ?? [] })) as Reward[];
  }

  // ── Wrong-answer tracking ─────────────────────────────────────

  async getWrongAttempts(sessionId: string, clueId: string): Promise<number> {
    const [row] = await this.db
      .select({ count: schema.wrongAttempts.count })
      .from(schema.wrongAttempts)
      .where(
        and(
          eq(schema.wrongAttempts.sessionId, sessionId),
          eq(schema.wrongAttempts.clueId, clueId),
        ),
      )
      .limit(1);
    return row?.count ?? 0;
  }

  async incrementWrongAttempts(sessionId: string, clueId: string): Promise<number> {
    const [result] = await this.db
      .insert(schema.wrongAttempts)
      .values({ sessionId, clueId, count: 1 })
      .onConflictDoUpdate({
        target: [schema.wrongAttempts.sessionId, schema.wrongAttempts.clueId],
        set: { count: sql`${schema.wrongAttempts.count} + 1` },
      })
      .returning({ count: schema.wrongAttempts.count });
    return result?.count ?? 1;
  }
}
