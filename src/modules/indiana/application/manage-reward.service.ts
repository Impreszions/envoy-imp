import { Injectable }          from '@nestjs/common';
import { randomUUID }           from 'crypto';
import type { Reward }          from '../domain/reward.entity';
import type { CreateRewardDto } from '../dto/create-reward.dto';
import type { ClaimRewardDto }  from '../dto/claim-reward.dto';
import { IndianaRepository }    from './ports/indiana.repository';

export interface ClaimRewardResult {
  rewardId:  string;
  name:      string;
  code:      string;
  sessionId: string;
  message:   string;
}

@Injectable()
export class ManageRewardService {
  constructor(private readonly repo: IndianaRepository) {}

  async create(dto: CreateRewardDto): Promise<Reward> {
    const hunt = await this.repo.findHuntById(dto.huntId);
    if (!hunt) throw new Error(`Hunt not found: ${dto.huntId}`);

    const reward: Reward = {
      id:                  randomUUID(),
      huntId:              dto.huntId,
      name:                dto.name,
      description:         dto.description,
      type:                dto.type,
      pointsRequired:      dto.pointsRequired,
      code:                dto.code,
      claimedBySessionIds: [],
      createdAt:           new Date(),
    };
    return this.repo.saveReward(reward);
  }

  async claim(rewardId: string, dto: ClaimRewardDto): Promise<ClaimRewardResult> {
    const reward = await this.repo.findRewardById(rewardId);
    if (!reward) throw new Error(`Reward not found: ${rewardId}`);

    const session = await this.repo.findSessionById(dto.sessionId);
    if (!session) throw new Error(`Session not found: ${dto.sessionId}`);
    if (session.huntId !== reward.huntId) throw new Error('Session belongs to a different hunt.');

    if (reward.claimedBySessionIds.includes(dto.sessionId)) {
      throw new Error('This reward has already been claimed for this session.');
    }

    if (session.totalPoints < reward.pointsRequired) {
      throw new Error(`Not enough points. Need ${reward.pointsRequired}, have ${session.totalPoints}.`);
    }

    reward.claimedBySessionIds.push(dto.sessionId);
    await this.repo.saveReward(reward);

    const claimCode = reward.code ?? `CLAIM-${randomUUID().slice(0, 8).toUpperCase()}`;
    return {
      rewardId:  reward.id,
      name:      reward.name,
      code:      claimCode,
      sessionId: dto.sessionId,
      message:   `Reward claimed! Your code: ${claimCode}`,
    };
  }
}
