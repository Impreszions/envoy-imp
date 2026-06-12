interface Props {
  earnedPoints: number
  completedCount: number
}

const STATIC_BOARD = [
  { name: 'Team Alpha',   points: 700 },
  { name: 'Team Bravo',   points: 550 },
  { name: 'Team Charlie', points: 400 },
]

const REWARDS = [
  {
    icon: '💵',
    name: 'RM50 VOUCHER',
    desc: 'Redeemable at any Sunway retail partner store.',
  },
  {
    icon: '🏅',
    name: 'DIGITAL EXPLORER BADGE',
    desc: 'Indiana Explorer — Certified Treasure Hunter.',
  },
  {
    icon: '📜',
    name: 'CERTIFICATE',
    desc: 'Official Certificate of Hunt Completion.',
  },
]

const RC  = ['r1', 'r2', 'r3', '']
const ROW = ['top1', 'top2', 'top3', '']

export default function LeaderboardView({ earnedPoints }: Props) {
  const base = STATIC_BOARD.map(e => ({ ...e, isMe: false }))
  if (earnedPoints > 0) base.push({ name: 'You', points: earnedPoints, isMe: true })

  const sorted = base
    .sort((a, b) => b.points - a.points)
    .map((e, i) => ({ ...e, rank: i + 1 }))

  return (
    <div className="page">

      {/* Leaderboard */}
      <div className="section-hd">
        <span className="section-title">// LEADERBOARD</span>
        <span className="section-sub">SUNWAY TREASURE HUNT</span>
      </div>

      <div className="lb-list">
        {sorted.map(entry => {
          const ri = Math.min(entry.rank - 1, 3)
          return (
            <div
              key={entry.name}
              className={`lb-row ${ROW[ri] ?? ''} ${entry.isMe ? 'me' : ''}`}
            >
              <div className={`rank-badge ${RC[ri]}`}>
                {entry.rank}
              </div>
              <span className="lb-name">
                {entry.name}
                {entry.isMe && <span className="you-badge">YOU</span>}
              </span>
              <span className="lb-pts">
                {entry.points} <span>PTS</span>
              </span>
            </div>
          )
        })}
      </div>

      {/* Rewards */}
      <div className="section-hd" style={{ marginTop: 48 }}>
        <span className="section-title">// REWARDS</span>
        <span className="section-sub">COMPLETE ALL MISSIONS TO UNLOCK</span>
      </div>

      <div className="rewards-grid">
        {REWARDS.map(r => (
          <div key={r.name} className="reward-card">
            <span className="reward-icon">{r.icon}</span>
            <div className="reward-name">{r.name}</div>
            <div className="reward-desc">{r.desc}</div>
          </div>
        ))}
      </div>

      {/* Footer */}
      <div className="footer">
        <span className="footer-left">
          © IMPRESZIONS 2025. ALL RIGHTS RESERVED.
        </span>
        <span className="footer-right">INDIANA MODULE</span>
      </div>

    </div>
  )
}
