import type { RewardType } from '../domain/reward.entity';

export interface CreateRewardDto {
  huntId:         string;
  name:           string;
  description:    string;
  type:           RewardType;
  pointsRequired: number;
  code?:          string;
}
