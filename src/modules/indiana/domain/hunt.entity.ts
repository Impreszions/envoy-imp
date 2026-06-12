// A Hunt is a treasure hunt game. An admin creates it with clues for players to solve.

export type HuntStatus = 'draft' | 'published' | 'active' | 'closed' | 'completed' | 'archived';

export interface Hunt {
  id:          string;
  title:       string;
  description: string;
  status:      HuntStatus;
  clueIds:     string[]; // ordered list of clue IDs in sequence
  createdAt:   Date;
}
