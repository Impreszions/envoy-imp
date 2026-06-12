// Central API service for the Indiana module.
// All fetch calls live here — change BASE_URL to point to any environment.

const BASE_URL = 'http://localhost:3000/api/indiana'

// ── Response types (mirror the backend) ───────────────────────

export interface ApiHunt {
  id:          string
  title:       string
  description: string
  status:      'draft' | 'published' | 'active' | 'closed' | 'completed' | 'archived'
  clueIds:     string[]
  createdAt:   string
}

export interface ApiClue {
  id:               string
  huntId:           string
  title:            string
  description:      string
  type:             'qr' | 'gps' | 'puzzle' | 'photo' | 'secret_code' | 'final_boss'
  answer:           string
  points:           number
  order:            number
  locationName?:    string
  gpsLat?:          number
  gpsLng?:          number
  gpsRadiusMeters?: number
}

export interface ApiPlayer {
  id:        string
  name:      string
  email:     string
  createdAt: string
}

export interface ApiSession {
  id:               string
  huntId:           string
  playerId:         string
  playerName:       string
  status:           'active' | 'completed' | 'abandoned'
  completedClueIds: string[]
  totalPoints:      number
  startedAt:        string
}

export interface ApiLeaderboardEntry {
  rank:           number
  playerId:       string
  playerName:     string
  totalPoints:    number
  completedClues: number
  sessionId:      string
}

export interface ApiReward {
  id:                  string
  huntId:              string
  name:                string
  description:         string
  type:                'voucher' | 'coupon' | 'badge' | 'certificate' | 'lucky_draw' | 'physical'
  pointsRequired:      number
  code?:               string
  claimedBySessionIds: string[]
  createdAt:           string
}

export interface CompleteResult {
  success:       boolean
  pointsAwarded: number
  totalPoints:   number
  huntCompleted: boolean
  attemptsLeft:  number | null
  locked:        boolean
  message:       string
}

export interface ClaimResult {
  rewardId:  string
  name:      string
  code:      string
  sessionId: string
  message:   string
}

export interface CreateChallengeDto {
  huntId:           string
  title:            string
  description:      string
  type:             ApiClue['type']
  answer:           string
  points:           number
  order:            number
  locationName?:    string
  gpsLat?:          number
  gpsLng?:          number
  gpsRadiusMeters?: number
}

// ── Internal helper ────────────────────────────────────────────

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error((body as { message?: string }).message ?? `HTTP ${res.status}`)
  }
  return res.json() as Promise<T>
}

// ── API surface ────────────────────────────────────────────────

export const api = {
  // Hunts
  getHunts: () =>
    request<ApiHunt[]>('/hunts'),

  createHunt: (title: string, description: string) =>
    request<ApiHunt>('/hunts', {
      method: 'POST',
      body: JSON.stringify({ title, description }),
    }),

  publishHunt: (huntId: string) =>
    request<ApiHunt>(`/hunts/${huntId}/publish`, { method: 'POST' }),

  closeHunt: (huntId: string) =>
    request<ApiHunt>(`/hunts/${huntId}/close`, { method: 'POST' }),

  getChallenges: (huntId: string) =>
    request<ApiClue[]>(`/hunts/${huntId}/challenges`),

  getLeaderboard: (huntId: string) =>
    request<ApiLeaderboardEntry[]>(`/hunts/${huntId}/leaderboard`),

  getRewards: (huntId: string) =>
    request<ApiReward[]>(`/hunts/${huntId}/rewards`),

  // Challenges
  createChallenge: (dto: CreateChallengeDto) =>
    request<ApiClue>('/challenges', {
      method: 'POST',
      body: JSON.stringify(dto),
    }),

  // Players
  registerPlayer: (name: string, email: string) =>
    request<ApiPlayer>('/players', {
      method: 'POST',
      body: JSON.stringify({ name, email }),
    }),

  // Sessions
  joinHunt: (huntId: string, playerId: string, playerName: string) =>
    request<ApiSession>('/sessions', {
      method: 'POST',
      body: JSON.stringify({ huntId, playerId, playerName }),
    }),

  completeChallenge: (
    sessionId: string,
    clueId:    string,
    answer:    string,
    gpsLat?:   number,
    gpsLng?:   number,
  ) =>
    request<CompleteResult>('/sessions/complete-challenge', {
      method: 'POST',
      body: JSON.stringify({ sessionId, clueId, answer, gpsLat, gpsLng }),
    }),

  // Rewards
  claimReward: (rewardId: string, sessionId: string) =>
    request<ClaimResult>(`/rewards/${rewardId}/claim`, {
      method: 'POST',
      body: JSON.stringify({ sessionId }),
    }),
}

// ── Mapper: ApiClue → frontend Challenge shape ─────────────────
// Imported by App.tsx to convert API data into what the roadmap/modal expect.

import type { Challenge, ChallengeType, ChallengeStatus } from '../data/mock'

const CLUE_TYPE_MAP: Record<ApiClue['type'], ChallengeType> = {
  qr:          'qr',
  gps:         'gps',
  puzzle:      'puzzle',
  photo:       'photo',
  secret_code: 'secret',
  final_boss:  'boss',
}

export function mapApiClues(
  clues:        ApiClue[],
  completedIds: string[],
): Challenge[] {
  const sorted = [...clues].sort((a, b) => a.order - b.order)

  return sorted.map((clue, i) => {
    const isCompleted  = completedIds.includes(clue.id)
    const prevComplete = i === 0 ? true : completedIds.includes(sorted[i - 1].id)

    let status: ChallengeStatus
    if (isCompleted)       status = 'completed'
    else if (prevComplete) status = 'available'
    else                   status = 'locked'

    return {
      id:          i + 1,
      apiId:       clue.id,
      title:       clue.title,
      type:        CLUE_TYPE_MAP[clue.type],
      points:      clue.points,
      status,
      instruction: clue.description,
      location:    clue.locationName,
      gpsCoords:   clue.gpsLat != null
        ? { lat: clue.gpsLat, lng: clue.gpsLng! }
        : undefined,
    }
  })
}
