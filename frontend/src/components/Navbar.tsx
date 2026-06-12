import type { View } from '../App'

interface Props {
  view:       View
  onNavigate: (v: View) => void
  points:     number
  isAdmin:    boolean
}

const PLAYER_TABS: { view: View; label: string }[] = [
  { view: 'player-dash', label: 'DASHBOARD' },
  { view: 'roadmap',     label: 'HUNT' },
  { view: 'leaderboard', label: 'LEADERBOARD' },
  { view: 'rewards',     label: 'REWARDS' },
]

const ADMIN_TABS: { view: View; label: string }[] = [
  { view: 'admin',            label: 'OVERVIEW' },
  { view: 'admin-hunts',      label: 'HUNTS' },
  { view: 'admin-challenges', label: 'CHALLENGES' },
  { view: 'admin-reports',    label: 'REPORTS' },
]

export default function Navbar({ view, onNavigate, points, isAdmin }: Props) {
  const tabs = isAdmin ? ADMIN_TABS : PLAYER_TABS

  return (
    <nav className="navbar">
      <div className="nav-logo" onClick={() => onNavigate('landing')} style={{ cursor: 'pointer' }}>
        ◈ INDIANA
      </div>

      <div className="nav-links">
        {tabs.map(t => (
          <button
            key={t.view}
            className={`nav-btn${view === t.view ? ' active' : ''}`}
            onClick={() => onNavigate(t.view)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {isAdmin ? (
        <button className="nav-btn nav-btn-switch" onClick={() => onNavigate('player-dash')}>
          ← PLAYER
        </button>
      ) : (
        <div className="nav-right-group">
          <div className="nav-points">◆ {points} PTS</div>
          <button className="nav-btn nav-btn-admin" onClick={() => onNavigate('admin')}>
            ADMIN
          </button>
        </div>
      )}
    </nav>
  )
}
