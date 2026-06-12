import { Injectable }          from '@nestjs/common';
import { randomUUID }           from 'crypto';
import type { HuntSession }     from '../domain/session.entity';
import type { JoinHuntDto }     from '../dto/join-hunt.dto';
import { IndianaRepository }    from './ports/indiana.repository';

@Injectable()
export class JoinHuntService {
  constructor(private readonly repo: IndianaRepository) {}

  async execute(dto: JoinHuntDto): Promise<HuntSession> {
    const hunt = await this.repo.findHuntById(dto.huntId);
    if (!hunt) throw new Error(`Hunt not found: ${dto.huntId}`);

    if (hunt.status !== 'published' && hunt.status !== 'active') {
      throw new Error(`Hunt is not open for players. Current status: ${hunt.status}`);
    }

    if (hunt.status === 'published') {
      hunt.status = 'active';
      await this.repo.saveHunt(hunt);
    }

    const session: HuntSession = {
      id:               randomUUID(),
      huntId:           dto.huntId,
      playerId:         dto.playerId,
      playerName:       dto.playerName,
      status:           'active',
      completedClueIds: [],
      totalPoints:      0,
      startedAt:        new Date(),
    };

    return this.repo.saveSession(session);
  }
}
