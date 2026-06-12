// Handles "player completes a challenge" — all 6 challenge types.
//
// Anti-cheat rules enforced:
//   1. Session must be active.
//   2. Clue must belong to this session's hunt.
//   3. Cannot complete the same clue twice.
//   4. Clues must be done in order (no skipping).
//   5. Answer must pass type-specific validation.
//   6. Wrong-answer limit: max 3 attempts for puzzle / secret_code / final_boss.
//      On 3rd failure the clue is locked for that session.
//   7. On success: points awarded; hunt marked complete when last clue is done.

import { Injectable }        from '@nestjs/common';
import type { CompleteClueDto } from '../dto/complete-clue.dto';
import type { Clue }            from '../domain/clue.entity';
import { IndianaRepository }    from './ports/indiana.repository';

export interface CompleteClueResult {
  success:        boolean;
  pointsAwarded:  number;
  totalPoints:    number;
  huntCompleted:  boolean;
  attemptsLeft:   number | null;
  locked:         boolean;
  message:        string;
}

const MAX_WRONG_ATTEMPTS = 3;

@Injectable()
export class CompleteClueService {
  constructor(private readonly repo: IndianaRepository) {}

  async execute(dto: CompleteClueDto): Promise<CompleteClueResult> {
    const session = await this.repo.findSessionById(dto.sessionId);
    if (!session) throw new Error(`Session not found: ${dto.sessionId}`);
    if (session.status !== 'active') throw new Error('Session is not active.');

    const clue = await this.repo.findClueById(dto.clueId);
    if (!clue) throw new Error(`Clue not found: ${dto.clueId}`);
    if (clue.huntId !== session.huntId) throw new Error('Clue does not belong to this hunt.');

    if (session.completedClueIds.includes(clue.id)) {
      return this.fail(session.totalPoints, 0, 'Clue already completed.');
    }

    const allClues = await this.repo.findCluesByHuntId(session.huntId);
    const blocker  = allClues.filter(c => c.order < clue.order)
                             .find(c => !session.completedClueIds.includes(c.id));
    if (blocker) {
      return this.fail(session.totalPoints, 0, `Complete challenge #${blocker.order} first.`);
    }

    const hasLimit = this.hasAnswerLimit(clue.type);
    if (hasLimit) {
      const attempts = await this.repo.getWrongAttempts(dto.sessionId, dto.clueId);
      if (attempts >= MAX_WRONG_ATTEMPTS) {
        return { ...this.fail(session.totalPoints, 0, 'Challenge locked — max attempts reached.'), locked: true };
      }
    }

    const correct = this.validateAnswer(clue, dto);
    if (!correct) {
      let attemptsLeft: number | null = null;
      if (hasLimit) {
        const total = await this.repo.incrementWrongAttempts(dto.sessionId, dto.clueId);
        attemptsLeft = Math.max(0, MAX_WRONG_ATTEMPTS - total);
        const locked = total >= MAX_WRONG_ATTEMPTS;
        const msg    = locked
          ? 'Challenge locked — max attempts reached.'
          : `Wrong answer. ${attemptsLeft} attempt${attemptsLeft === 1 ? '' : 's'} left.`;
        return { success: false, pointsAwarded: 0, totalPoints: session.totalPoints, huntCompleted: false, attemptsLeft, locked, message: msg };
      }
      return this.fail(session.totalPoints, 0, 'Wrong answer. Try again.');
    }

    session.completedClueIds.push(clue.id);
    session.totalPoints += clue.points;

    const huntCompleted = session.completedClueIds.length === allClues.length;
    if (huntCompleted) {
      session.status = 'completed';
      session.completedAt = new Date();
    }
    await this.repo.saveSession(session);

    return {
      success:       true,
      pointsAwarded: clue.points,
      totalPoints:   session.totalPoints,
      huntCompleted,
      attemptsLeft:  null,
      locked:        false,
      message:       huntCompleted
        ? 'Hunt completed! Congratulations, explorer!'
        : `Correct! +${clue.points} points.`,
    };
  }

  private validateAnswer(clue: Clue, dto: CompleteClueDto): boolean {
    switch (clue.type) {
      case 'qr':          return clue.answer === dto.answer;
      case 'gps':         return this.validateGps(clue, dto.gpsLat, dto.gpsLng);
      case 'photo':       return dto.answer.trim().length > 0;
      case 'puzzle':
      case 'secret_code':
      case 'final_boss':  return clue.answer.trim().toLowerCase() === dto.answer.trim().toLowerCase();
    }
  }

  private validateGps(clue: Clue, lat?: number, lng?: number): boolean {
    if (lat == null || lng == null) return false;
    if (clue.gpsLat == null || clue.gpsLng == null) return false;
    const radius = clue.gpsRadiusMeters ?? 50;
    return this.haversineMeters(clue.gpsLat, clue.gpsLng, lat, lng) <= radius;
  }

  private haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const R    = 6_371_000;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a    =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLng / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  private hasAnswerLimit(type: Clue['type']): boolean {
    return type === 'puzzle' || type === 'secret_code' || type === 'final_boss';
  }

  private fail(totalPoints: number, attemptsLeft: number, message: string): CompleteClueResult {
    return { success: false, pointsAwarded: 0, totalPoints, huntCompleted: false, attemptsLeft, locked: false, message };
  }
}
