import type { View } from '../../App'
import { ADMIN_ACTIVITY } from '../../data/mock'

interface Props {
  onNavigate: (v: View) => void
}

const STATS = [
  { icon: '👥', val: '42',   lbl: 'TOTAL PLAYERS',     sub: '+8 TODAY' },
  { icon: '🏹', val: '1',    lbl: 'ACTIVE HUNTS',       sub: 'SUNWAY CITY' },
  { icon: '✓',  val: '18',   lbl: 'COMPLETIONS TODAY',  sub: '43% RATE' },
  { icon: '◆',  val: '612',  lbl: 'AVG SCORE',          sub: '/ 1100 MAX' },
]

const QUICK_ACTIONS: { icon: string; label: string; desc: string; view: View }[] = [
  { icon: '🗺', label: 'MANAGE HUNTS',       desc: 'Create, edit, publish hunts',   view: 'admin-hunts'      },
  { icon: '⚙', label: 'CHALLENGES',          desc: 'Configure missions and points', view: 'admin-challenges' },
  { icon: '📊', label: 'VIEW REPORTS',        desc: 'Analytics and player stats',    view: 'admin-reports'    },
]

export default function AdminDashboard({ onNavigate }: Props) {
  return (
    <div className="adm-page">

      {/* ── HEADER ── */}
      <div className="adm-header">
        <div>
          <div className="adm-eyebrow">
            <span className="adm-badge">ADMIN</span>
            INDIANA MODULE
          </div>
          <h1 className="adm-title">MISSION CONTROL</h1>
          <p className="adm-sub">Real-time hunt overview · Sunway City Hunt · 10 Aug 2025</p>
        </div>
      </div>

      {/* ── STAT GRID ── */}
      <div className="adm-stat-grid">
        {STATS.map(s => (
          <div key={s.lbl} className="adm-stat-card">
            <div className="adm-stat-icon">{s.icon}</div>
            <div className="adm-stat-val">{s.val}</div>
            <div className="adm-stat-lbl">{s.lbl}</div>
            <div className="adm-stat-sub">{s.sub}</div>
          </div>
        ))}
      </div>

      {/* ── CONTENT ROW ── */}
      <div className="adm-row">

        {/* Activity Feed */}
        <div className="adm-section" style={{ flex: 2 }}>
          <div className="adm-section-title">// LIVE ACTIVITY FEED</div>
          <div className="adm-activity-list">
            {ADMIN_ACTIVITY.map((a, i) => (
              <div key={i} className="adm-activity-row">
                <div className="adm-activity-dot" />
                <div className="adm-activity-body">
                  <span className="adm-activity-player">{a.player}</span>
                  <span className="adm-activity-action">{a.action}</span>
                </div>
                <div className="adm-activity-right">
                  <span className="adm-activity-pts">{a.pts}</span>
                  <span className="adm-activity-time">{a.time}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="adm-section adm-quick-section" style={{ flex: 1 }}>
          <div className="adm-section-title">// QUICK ACTIONS</div>
          <div className="adm-quick-list">
            {QUICK_ACTIONS.map(q => (
              <button
                key={q.label}
                className="adm-quick-card"
                onClick={() => onNavigate(q.view)}
              >
                <div className="adm-quick-icon">{q.icon}</div>
                <div>
                  <div className="adm-quick-name">{q.label}</div>
                  <div className="adm-quick-desc">{q.desc}</div>
                </div>
              </button>
            ))}
          </div>
        </div>

      </div>

      <footer className="footer">
        <span className="footer-left">© IMPRESZIONS 2025 — ADMIN CONSOLE</span>
        <span className="footer-right">INDIANA v1.0</span>
      </footer>

    </div>
  )
}
