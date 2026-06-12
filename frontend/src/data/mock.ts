export type ChallengeType   = 'qr' | 'gps' | 'puzzle' | 'photo' | 'secret' | 'boss'
export type ChallengeStatus = 'completed' | 'available' | 'locked'
export type RewardType      = 'voucher' | 'coupon' | 'badge' | 'certificate' | 'lucky-draw' | 'physical'
export type RewardStatus    = 'locked' | 'available' | 'claimed'
export type HuntStatus      = 'draft' | 'published' | 'closed'

export interface Challenge {
  id:           number
  apiId?:       string   // UUID from backend — present when loaded from API
  title:        string
  type:         ChallengeType
  points:       number
  status:       ChallengeStatus
  instruction:  string
  location?:    string
  gpsCoords?:   { lat: number; lng: number }
  puzzleAnswer?: string
  secretCode?:  string
  hint?:        string
}

export interface Player {
  id:             number
  name:           string
  avatar:         string
  score:          number
  completedCount: number
  teamId:         number | null
  joinedAt:       string
  isMe?:          boolean
}

export interface Team {
  id:             number
  name:           string
  score:          number
  memberCount:    number
  completedCount: number
}

export interface Reward {
  id:             number
  apiId?:         string   // UUID from backend — present when loaded from API
  icon:           string
  name:           string
  desc:           string
  type:           RewardType
  pointsRequired: number
  status:         RewardStatus
  code?:          string
}

export interface Hunt {
  id:             number
  name:           string
  status:         HuntStatus
  playerCount:    number
  challengeCount: number
  totalPoints:    number
  startDate:      string
  endDate:        string
  location:       string
}

export const CHALLENGES: Challenge[] = [
  {
    id: 1, title: 'Main Entrance QR Scan', type: 'qr', points: 100,
    status: 'completed',
    instruction: 'Go to the main entrance and scan the checkpoint QR code.',
    location: 'Main Lobby',
  },
  {
    id: 2, title: 'GPS Coordinate Lock', type: 'gps', points: 150,
    status: 'available',
    instruction: 'Navigate to the exact GPS coordinates and perform a location check-in.',
    location: 'Rooftop Garden',
    gpsCoords: { lat: 3.1569, lng: 101.7123 },
  },
  {
    id: 3, title: 'The Ancient Cipher', type: 'puzzle', points: 200,
    status: 'locked',
    instruction: 'Decode the ancient cipher carved on the stone wall. The answer is the name of this module.',
    puzzleAnswer: 'INDIANA',
    hint: 'Think of the adventure module name.',
  },
  {
    id: 4, title: 'Evidence Capture', type: 'photo', points: 150,
    status: 'locked',
    instruction: 'Take a selfie with the red landmark statue at the central atrium and upload your photo as proof.',
    location: 'Central Atrium',
  },
  {
    id: 5, title: 'The Secret Password', type: 'secret', points: 200,
    status: 'locked',
    instruction: 'Find the hidden message embedded in the mural near the east corridor. Enter the 9-character code exactly.',
    secretCode: 'ENVOY2025',
  },
  {
    id: 6, title: 'Final Boss Challenge', type: 'boss', points: 300,
    status: 'locked',
    instruction: 'The ultimate test. All previous clues converge here. Solve the final puzzle to claim the treasure.',
    puzzleAnswer: 'TREASURE',
  },
]

export const TOTAL_POINTS = CHALLENGES.reduce((s, c) => s + c.points, 0)

export const PLAYERS: Player[] = [
  { id: 1,  name: 'Alex Mercer',  avatar: 'AM', score: 1100, completedCount: 6, teamId: 1, joinedAt: '09:12' },
  { id: 2,  name: 'Sarah Chen',   avatar: 'SC', score: 950,  completedCount: 5, teamId: 1, joinedAt: '09:15' },
  { id: 3,  name: 'Reza Ibrahim', avatar: 'RI', score: 900,  completedCount: 5, teamId: 2, joinedAt: '09:10' },
  { id: 4,  name: 'Maya Lim',     avatar: 'ML', score: 750,  completedCount: 4, teamId: 2, joinedAt: '09:20' },
  { id: 5,  name: 'Jordan Park',  avatar: 'JP', score: 600,  completedCount: 4, teamId: 3, joinedAt: '09:18' },
  { id: 6,  name: 'Priya Nair',   avatar: 'PN', score: 450,  completedCount: 3, teamId: 3, joinedAt: '09:25' },
  { id: 7,  name: 'Kai Tanaka',   avatar: 'KT', score: 350,  completedCount: 2, teamId: null, joinedAt: '09:30' },
  { id: 8,  name: 'Lena Müller',  avatar: 'LM', score: 250,  completedCount: 2, teamId: null, joinedAt: '09:35' },
  { id: 9,  name: 'Omar Khalid',  avatar: 'OK', score: 200,  completedCount: 1, teamId: null, joinedAt: '09:40' },
  { id: 10, name: 'You',          avatar: 'ME', score: 250,  completedCount: 2, teamId: null, joinedAt: '09:38', isMe: true },
]

export const TEAMS: Team[] = [
  { id: 1, name: 'Alpha Squadron', score: 2050, memberCount: 3, completedCount: 6 },
  { id: 2, name: 'Delta Force',    score: 1650, memberCount: 3, completedCount: 5 },
  { id: 3, name: 'Echo Team',      score: 1050, memberCount: 2, completedCount: 4 },
  { id: 4, name: 'Bravo Unit',     score: 800,  memberCount: 2, completedCount: 3 },
]

export const REWARDS: Reward[] = [
  {
    id: 1, icon: '💵', name: 'RM50 VOUCHER', type: 'voucher',
    desc: 'Redeemable at any partner retail store across the venue.',
    pointsRequired: 100, status: 'claimed', code: 'HUNT-V50-X9K2',
  },
  {
    id: 2, icon: '🎟️', name: 'MYSTERY COUPON', type: 'coupon',
    desc: '20% discount on your next registered experience.',
    pointsRequired: 250, status: 'available', code: 'HUNT-C20-7YM3',
  },
  {
    id: 3, icon: '🏅', name: 'EXPLORER BADGE', type: 'badge',
    desc: 'Indiana Explorer — Certified Digital Treasure Hunter.',
    pointsRequired: 450, status: 'locked',
  },
  {
    id: 4, icon: '📜', name: 'COMPLETION CERT', type: 'certificate',
    desc: 'Official Certificate of Indiana Hunt Completion.',
    pointsRequired: 700, status: 'locked',
  },
  {
    id: 5, icon: '🎰', name: 'LUCKY DRAW ENTRY', type: 'lucky-draw',
    desc: 'One golden ticket into the grand prize lucky draw event.',
    pointsRequired: 900, status: 'locked',
  },
  {
    id: 6, icon: '🏆', name: 'PHYSICAL PRIZE', type: 'physical',
    desc: 'Top 3 finishers win exclusive limited-edition merchandise.',
    pointsRequired: 1100, status: 'locked',
  },
]

export const HUNTS: Hunt[] = [
  {
    id: 1, name: 'SUNWAY CITY HUNT', status: 'published',
    playerCount: 42, challengeCount: 6, totalPoints: 1100,
    startDate: '2025-08-10', endDate: '2025-08-10',
    location: 'Sunway City, KL',
  },
  {
    id: 2, name: 'KLCC EXPLORER', status: 'draft',
    playerCount: 0, challengeCount: 4, totalPoints: 700,
    startDate: '2025-09-05', endDate: '2025-09-05',
    location: 'KLCC, KL',
  },
  {
    id: 3, name: 'OLD TOWN HERITAGE', status: 'closed',
    playerCount: 88, challengeCount: 8, totalPoints: 1500,
    startDate: '2025-07-15', endDate: '2025-07-15',
    location: 'Petaling Street, KL',
  },
]

export const ADMIN_ACTIVITY = [
  { player: 'Alex Mercer',  action: 'Completed Final Boss',       time: '11:42', pts: '+300' },
  { player: 'Sarah Chen',   action: 'Uploaded Evidence Photo',    time: '11:38', pts: '+150' },
  { player: 'Reza Ibrahim', action: 'Solved The Ancient Cipher',  time: '11:35', pts: '+200' },
  { player: 'Maya Lim',     action: 'GPS Check-in at Rooftop',    time: '11:30', pts: '+150' },
  { player: 'Jordan Park',  action: 'Scanned Main Entrance QR',   time: '11:22', pts: '+100' },
  { player: 'Priya Nair',   action: 'Joined hunt session',        time: '11:18', pts: '—'    },
]
