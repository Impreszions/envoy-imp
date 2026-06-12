import type { View } from '../App'
import type { Challenge } from '../data/mock'

interface Props {
  earnedPoints:   number
  completedCount: number
  challenges:     Challenge[]
  playerName:     string
  onNavigate:     (v: View) => void
}

const RANK_MAP: Record<number, string> = { 1: 'ELITE', 2: 'VETERAN', 3: 'HUNTER', 4: 'SCOUT' }

const RECENT_DONE = [
  { title: 'Main Entrance QR Scan', pts: 100, time: '09:38', type: 'QR SCAN' },
  { title: 'GPS Coordinate Lock',   pts: 150, time: '09:52', type: 'GPS'     },
]

export default function PlayerDashboard({ earnedPoints, completedCount, challenges, playerName, onNavigate }: Props) {
  const totalPts      = challenges.reduce((s, c) => s + c.points, 0) || 1100
  const pct           = Math.round((earnedPoints / totalPts) * 100)
  const rankLabel     = RANK_MAP[Math.min(completedCount, 4)] ?? 'EXPLORER'
  const nextChallenge = challenges.find(c => c.status === 'available')
  const playerRank    = 7

  return (
    <div className="pdash-page">

      {/* ── PLAYER HERO CARD ── */}
      <div className="pdash-hero">
        <div className="pdash-left">
          <div className="pdash-avatar">ME</div>
          <div className="pdash-info">
            <div className="pdash-name">{playerName}</div>
            <div className="pdash-chips">
              <span className="pdash-chip pdash-chip-red">RANK #{playerRank}</span>
              <span className="pdash-chip pdash-chip-ghost">SOLO PLAYER</span>
              <span className="pdash-chip pdash-chip-ghost">{rankLabel}</span>
            </div>
          </div>
        </div>
        <div className="pdash-right">
          <div className="pdash-progress-label">
            <span>HUNT PROGRESS</span>
            <span>{pct}%</span>
          </div>
          <div className="pdash-progress-track">
            <div className="pdash-progress-fill" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </div>

      {/* ── STATS ROW ── */}
      <div className="pdash-stats">
        <div className="pdash-stat">
          <div className="pdash-stat-val" style={{ color: 'var(--red)' }}>{earnedPoints}</div>
          <div className="pdash-stat-lbl">TOTAL SCORE</div>
          <div className="pdash-stat-sub">/{totalPts} PTS</div>
        </div>
        <div className="pdash-stat-sep" />
        <div className="pdash-stat">
          <div className="pdash-stat-val">{completedCount}</div>
          <div className="pdash-stat-lbl">MISSIONS DONE</div>
          <div className="pdash-stat-sub">/{challenges.length}&nbsp;TOTAL</div>
        </div>
        <div className="pdash-stat-sep" />
        <div className="pdash-stat">
          <div className="pdash-stat-val">#{playerRank}</div>
          <div className="pdash-stat-lbl">LEADERBOARD</div>
          <div className="pdash-stat-sub">OUT OF 42</div>
        </div>
        <div className="pdash-stat-sep" />
        <div className="pdash-stat">
          <div className="pdash-stat-val">28<span style={{ fontSize: 14, color: 'var(--white-40)' }}>m</span></div>
          <div className="pdash-stat-lbl">TIME ELAPSED</div>
          <div className="pdash-stat-sub">SINCE START</div>
        </div>
      </div>

      {/* ── ACTIVE MISSION ── */}
      <div className="pdash-section">
        <div className="pdash-section-title">// ACTIVE MISSION</div>
        {nextChallenge ? (
          <div className="pdash-active-card">
            <div className="pdash-active-left">
              <div className="pdash-active-badge">NEXT UP</div>
              <div className="pdash-active-title">{nextChallenge.title}</div>
              <div className="pdash-active-instr">{nextChallenge.instruction}</div>
            </div>
            <div className="pdash-active-right">
              <div className="pdash-active-pts">{nextChallenge.points}</div>
              <div className="pdash-active-pts-lbl">PTS</div>
              <button className="pdash-active-btn" onClick={() => onNavigate('roadmap')}>
                START ›
              </button>
            </div>
          </div>
        ) : (
          <div className="pdash-complete-card">
            <span style={{ fontSize: 32 }}>🏆</span>
            <div>ALL MISSIONS COMPLETE</div>
          </div>
        )}
      </div>

      {/* ── RECENT ACTIVITY ── */}
      <div className="pdash-cols">
        <div className="pdash-section" style={{ flex: 1 }}>
          <div className="pdash-section-title">// RECENT ACTIVITY</div>
          <div className="pdash-activity-list">
            {RECENT_DONE.map(a => (
              <div key={a.title} className="pdash-activity-item">
                <div className="pdash-activity-icon">✓</div>
                <div className="pdash-activity-body">
                  <div className="pdash-activity-name">{a.title}</div>
                  <div className="pdash-activity-meta">{a.type} · {a.time}</div>
                </div>
                <div className="pdash-activity-pts">+{a.pts}</div>
              </div>
            ))}
          </div>
        </div>

        {/* ── QUICK ACTIONS ── */}
        <div className="pdash-section pdash-quick-section">
          <div className="pdash-section-title">// QUICK ACTIONS</div>
          <div className="pdash-quick-list">
            <button className="pdash-quick-btn" onClick={() => onNavigate('roadmap')}>
              <span className="pdash-quick-icon">🗺</span>
              <span>VIEW HUNT MAP</span>
            </button>
            <button className="pdash-quick-btn" onClick={() => onNavigate('leaderboard')}>
              <span className="pdash-quick-icon">🏅</span>
              <span>LEADERBOARD</span>
            </button>
            <button className="pdash-quick-btn" onClick={() => onNavigate('rewards')}>
              <span className="pdash-quick-icon">🎁</span>
              <span>MY REWARDS</span>
            </button>
          </div>
        </div>
      </div>

      <footer className="footer">
        <span className="footer-left">© IMPRESZIONS 2025. ALL RIGHTS RESERVED.</span>
        <span className="footer-right">INDIANA MODULE</span>
      </footer>

    </div>
  )
}
