import type { Challenge, ChallengeType } from '../data/mock'

interface Props {
  challenges:     Challenge[]
  completedCount: number
  earnedPoints:   number
  onOpenChallenge: (c: Challenge) => void
}

type NodeStatus = 'completed' | 'current' | 'locked'

function toNodeStatus(ch: Challenge): NodeStatus {
  if (ch.status === 'completed') return 'completed'
  if (ch.status === 'available') return 'current'
  return 'locked'
}

const TYPE_LABEL: Record<ChallengeType, string> = {
  qr:     'QR SCAN',
  gps:    'GPS',
  puzzle: 'PUZZLE',
  photo:  'PHOTO',
  secret: 'SECRET',
  boss:   'FINAL BOSS',
}

const TYPE_ICON: Record<ChallengeType, string> = {
  qr:     '📱',
  gps:    '🛰',
  puzzle: '🔐',
  photo:  '📸',
  secret: '🔑',
  boss:   '💀',
}

const TYPE_CLASS: Record<ChallengeType, string> = {
  qr:     'type-qr',
  gps:    'type-gps',
  puzzle: 'type-puzzle',
  photo:  'type-photo',
  secret: 'type-secret',
  boss:   'type-boss',
}

// 6 nodes evenly spaced
const LEFT_PCTS = ['8.33%', '25%', '41.67%', '58.33%', '75%', '91.67%']

// Smooth wave path through 6 alternating nodes (top at odd idx, bottom at even)
const WAVE =
  'M 0,50 C 3,50 5,35 8.33,35 C 12,35 21.5,65 25,65 C 28.5,65 38,35 41.67,35 C 45,35 55,65 58.33,65 C 61.5,65 71.5,35 75,35 C 78.5,35 88.5,65 91.67,65 C 95,65 97,50 100,50'

const NODE_PATH_PCT = [10, 26, 43, 59, 76, 93]

function CircularProgress({ pct }: { pct: number }) {
  const r    = 38
  const circ = 2 * Math.PI * r
  const off  = circ - (pct / 100) * circ
  return (
    <div className="circ-progress">
      <svg viewBox="0 0 100 100" className="circ-svg">
        <circle cx="50" cy="50" r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="5" />
        <circle
          cx="50" cy="50" r={r} fill="none"
          stroke="#FF0000" strokeWidth="5" strokeLinecap="round"
          strokeDasharray={`${circ} ${circ}`}
          strokeDashoffset={off}
          transform="rotate(-90 50 50)"
          style={{ filter: 'drop-shadow(0 0 6px rgba(255,0,0,0.7))' }}
        />
        <text x="50" y="46" textAnchor="middle" fill="#fff"
          fontSize="18" fontFamily="'Zen Dots',sans-serif">{pct}%</text>
        <text x="50" y="60" textAnchor="middle"
          fill="rgba(255,255,255,0.35)" fontSize="7"
          fontFamily="'JetBrains Mono',monospace" letterSpacing="1">COMPLETE</text>
      </svg>
      <div className="circ-label">OVERALL PROGRESS</div>
    </div>
  )
}

export default function RoadmapView({ challenges, completedCount, earnedPoints, onOpenChallenge }: Props) {
  const totalPts        = challenges.reduce((s, c) => s + c.points, 0)
  const pct             = Math.round((completedCount / (challenges.length || 1)) * 100)
  const completedPathLen = completedCount > 0 ? NODE_PATH_PCT[completedCount - 1] : 0

  return (
    <div className="roadmap-page">
      <div className="roadmap-inner">

        <div className="rm-deco-line rm-deco-h1" />
        <div className="rm-deco-dot rm-deco-d1" />
        <div className="rm-deco-dot rm-deco-d2" />

        {/* ── HEADER ── */}
        <div className="rm-header">
          <div className="rm-header-left">
            <div className="rm-brand">INDIANA TREASURE HUNT</div>
            <h1 className="rm-title">
              <span className="rm-title-white">CHALLENGE</span>
              <br />
              <span className="rm-title-red">ROADMAP</span>
            </h1>
            <p className="rm-sub">
              COMPLETE MISSIONS · EARN POINTS · UNLOCK THE NEXT ADVENTURE
            </p>
          </div>
          <div className="hero-status-card">
            <div className="hero-status-label">YOUR SCORE</div>
            <div className="hero-status-icon" style={{ fontFamily: "'Zen Dots'" }}>{earnedPoints}</div>
            <div className="hero-status-rank">PTS</div>
          </div>
        </div>

        {/* ── ROADMAP TRACK ── */}
        <div className="rm-track">
          <svg
            className="rm-svg"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {/* Dashed base track */}
            <path d={WAVE} pathLength="100" fill="none"
              stroke="rgba(255,255,255,0.09)" strokeWidth="0.6" strokeDasharray="2 1" />

            {/* Red glow on completed portion */}
            {completedPathLen > 0 && (
              <>
                <path d={WAVE} pathLength="100" fill="none"
                  stroke="rgba(255,0,0,0.14)" strokeWidth="4"
                  strokeDasharray={`${completedPathLen} 100`} />
                <path d={WAVE} pathLength="100" fill="none"
                  stroke="rgba(255,0,0,0.60)" strokeWidth="0.5"
                  strokeDasharray={`${completedPathLen} 100`} />
              </>
            )}
          </svg>

          {challenges.map((ch, i) => {
            const st    = toNodeStatus(ch)
            const isTop = i % 2 === 0

            return (
              <div
                key={ch.id}
                className={`rm-node ${isTop ? 'rm-node-top' : 'rm-node-bot'}`}
                style={{ left: LEFT_PCTS[i] }}
              >
                <div className={`rm-card rm-card-${st}`}>
                  <div className="rm-card-num">MISSION {String(i + 1).padStart(2, '0')}</div>

                  <div className={`rm-ring rm-ring-${st}`}>
                    {st === 'completed' && <span>✓</span>}
                    {st === 'current'   && <span>{TYPE_ICON[ch.type]}</span>}
                    {st === 'locked'    && <span>🔒</span>}
                  </div>

                  <div className="rm-card-name">{ch.title}</div>

                  <div className="rm-card-row">
                    <span className={`type-badge ${TYPE_CLASS[ch.type]}`}>
                      {TYPE_LABEL[ch.type]}
                    </span>
                    <span className="rm-card-pts">{ch.points}</span>
                  </div>

                  <div className={`rm-status rm-status-${st}`}>
                    {st === 'completed' ? '✓ COMPLETED' : st === 'current' ? '● ACTIVE' : '⬛ LOCKED'}
                  </div>

                  <button
                    className={`rm-btn rm-btn-${st}`}
                    disabled={st === 'locked'}
                    onClick={() => st !== 'locked' && onOpenChallenge(ch)}
                  >
                    {st === 'completed' ? 'VIEW' : st === 'current' ? 'START MISSION' : 'LOCKED'}
                  </button>
                </div>

                <div className={`rm-dot rm-dot-${st}`} />
              </div>
            )
          })}
        </div>

        {/* ── BOTTOM: OVERVIEW + CIRCULAR PROGRESS ── */}
        <div className="rm-bottom">
          <div className="rm-overview">
            <div className="rm-overview-title">CHALLENGE OVERVIEW</div>
            <div className="rm-overview-cards">
              <div className="ov-card">
                <span className="ov-n">{challenges.length}</span>
                <span className="ov-l">TOTAL MISSIONS</span>
              </div>
              <div className="ov-sep" />
              <div className="ov-card">
                <span className="ov-n">{totalPts}</span>
                <span className="ov-l">TOTAL POINTS</span>
              </div>
              <div className="ov-sep" />
              <div className="ov-card">
                <span className="ov-n">{completedCount}/{challenges.length}</span>
                <span className="ov-l">COMPLETED</span>
              </div>
              <div className="ov-sep" />
              <div className="ov-card">
                <span className="ov-n">{earnedPoints}<span className="ov-unit"> PTS</span></span>
                <span className="ov-l">YOUR SCORE</span>
              </div>
            </div>
          </div>
          <CircularProgress pct={pct} />
        </div>

        <footer className="hero-footer">
          <span className="hero-footer-left">© IMPRESZIONS 2025. ALL RIGHTS RESERVED.</span>
          <span className="hero-footer-right">PRIVACY POLICY</span>
        </footer>

      </div>
    </div>
  )
}
