// Data a player must provide when joining a hunt.

export interface JoinHuntDto {
  huntId: string;
  playerId: string;
  playerName: string;
}
