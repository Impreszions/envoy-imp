export type RewardType =
  | 'voucher'
  | 'coupon'
  | 'badge'
  | 'certificate'
  | 'lucky_draw'
  | 'physical';

export interface Reward {
  id:                  string;
  huntId:              string;
  name:                string;
  description:         string;
  type:                RewardType;
  pointsRequired:      number;
  code?:               string;   // pre-set voucher / coupon code
  claimedBySessionIds: string[]; // sessions that have claimed this reward
  createdAt:           Date;
}
