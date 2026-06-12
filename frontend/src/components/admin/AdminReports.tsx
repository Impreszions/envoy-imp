import { PLAYERS } from '../../data/mock'

const SUMMARY = [
  { val: '42',    lbl: 'TOTAL PLAYERS',   sub: 'REGISTERED' },
  { val: '18',    lbl: 'COMPLETIONS',     sub: '43% FINISH RATE' },
  { val: '28m',   lbl: 'AVG COMPLETION',  sub: 'TIME' },
  { val: '38',    lbl: 'REWARDS CLAIMED', sub: 'ACROSS ALL TYPES' },
]

const DIFFICULTY = [
  { name: 'Final Boss Challenge',  pct: 94, color: 'var(--red)' },
  { name: 'The Secret Password',   pct: 68, color: '#ff6600' },
  { name: 'The Ancient Cipher',    pct: 52, color: '#ffaa00' },
  { name: 'Evidence Capture',      pct: 41, color: '#ffcc00' },
  { name: 'GPS Coordinate Lock',   pct: 28, color: 'var(--green)' },
  { name: 'Main Entrance QR Scan', pct: 8,  color: 'var(--green)' },
]

const REWARD_CLAIMS = [
  { name: 'RM50 VOUCHER',     count: 18, pct: 100 },
  { name: 'MYSTERY COUPON',   count: 12, pct: 67  },
  { name: 'EXPLORER BADGE',   count: 5,  pct: 28  },
  { name: 'CERTIFICATE',      count: 3,  pct: 17  },
]

const TOP_PLAYERS = PLAYERS
  .filter(p => !p.isMe)
  .sort((a, b) => b.score - a.score)
  .slice(0, 5)

export default function AdminReports() {
  return (
    <div className="adm-page">

      <div className="adm-header">
        <div>
          <div className="adm-eyebrow"><span className="adm-badge">ADMIN</span> REPORTS & ANALYTICS</div>
          <h1 className="adm-title">REPORTS</h1>
          <p className="adm-sub">Sunway City Hunt · 10 Aug 2025 · Live data</p>
        </div>
        <button className="adm-primary-btn">↓ EXPORT CSV</button>
      </div>

      {/* ── SUMMARY STATS ── */}
      <div className="adm-stat-grid">
        {SUMMARY.map(s => (
          <div key={s.lbl} className="adm-stat-card">
            <div className="adm-stat-val">{s.val}</div>
            <div className="adm-stat-lbl">{s.lbl}</div>
            <div className="adm-stat-sub">{s.sub}</div>
          </div>
        ))}
      </div>

      <div className="adm-row">

        {/* ── DIFFICULTY CHART ── */}
        <div className="adm-section" style={{ flex: 2 }}>
          <div className="adm-section-title">// CHALLENGE DIFFICULTY (% FAILED)</div>
          <div className="chart-list">
            {DIFFICULTY.map(d => (
              <div key={d.name} className="chart-row">
                <div className="chart-row-label">{d.name}</div>
                <div className="chart-row-track">
                  <div
                    className="chart-row-fill"
                    style={{ width: `${d.pct}%`, background: d.color, boxShadow: `0 0 8px ${d.color}55` }}
                  />
                </div>
                <div className="chart-row-val">{d.pct}%</div>
              </div>
            ))}
          </div>
        </div>

        {/* ── TOP PLAYERS ── */}
        <div className="adm-section" style={{ flex: 1 }}>
          <div className="adm-section-title">// TOP 5 PLAYERS</div>
          <div className="adm-top-list">
            {TOP_PLAYERS.map((p, i) => (
              <div key={p.id} className="adm-top-row">
                <div className={`adm-top-rank ${i === 0 ? 'rank-gold' : i === 1 ? 'rank-silver' : ''}`}>
                  {i + 1}
                </div>
                <div className="adm-top-avatar">{p.avatar}</div>
                <div className="adm-top-name">{p.name}</div>
                <div className="adm-top-pts">{p.score} <span>PTS</span></div>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* ── REWARD CLAIMS ── */}
      <div className="adm-section">
        <div className="adm-section-title">// REWARDS CLAIMED</div>
        <div className="chart-list">
          {REWARD_CLAIMS.map(r => (
            <div key={r.name} className="chart-row">
              <div className="chart-row-label">{r.name}</div>
              <div className="chart-row-track">
                <div
                  className="chart-row-fill"
                  style={{ width: `${r.pct}%`, background: 'rgba(255,0,0,0.8)', boxShadow: '0 0 8px rgba(255,0,0,0.4)' }}
                />
              </div>
              <div className="chart-row-val">{r.count} claimed</div>
            </div>
          ))}
        </div>
      </div>

      {/* ── PLAYER TABLE ── */}
      <div className="adm-section">
        <div className="adm-section-title">// ALL PLAYERS ({PLAYERS.length - 1})</div>
        <div className="tbl-wrap">
          <table className="tbl">
            <thead>
              <tr>
                <th>RANK</th>
                <th>PLAYER</th>
                <th>SCORE</th>
                <th>MISSIONS</th>
                <th>TEAM</th>
                <th>JOINED</th>
              </tr>
            </thead>
            <tbody>
              {PLAYERS.filter(p => !p.isMe).map((p, i) => (
                <tr key={p.id}>
                  <td className="tbl-mono tbl-dim">#{i + 1}</td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div className="adm-top-avatar">{p.avatar}</div>
                      {p.name}
                    </div>
                  </td>
                  <td><span className="tbl-pts">{p.score}</span></td>
                  <td>{p.completedCount}/6</td>
                  <td className="tbl-dim">{p.teamId ? `TEAM ${p.teamId}` : 'SOLO'}</td>
                  <td className="tbl-mono tbl-dim">{p.joinedAt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <footer className="footer">
        <span className="footer-left">© IMPRESZIONS 2025 — ADMIN CONSOLE</span>
        <span className="footer-right">INDIANA v1.0</span>
      </footer>

    </div>
  )
}
