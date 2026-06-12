interface Props {
  onStartHunt: () => void
  onViewLeaderboard: () => void
}

const OBJECTIVES = ['FIND THE HIDDEN TREASURE', 'SOLVE THE CLUES']
const EQUIPMENT  = ['MAP', 'COMPASS', 'NOTEBOOK', 'COURAGE']

export default function Dashboard({ onStartHunt }: Props) {
  return (
    <div className="hero-page">
      <div className="hero-inner">

        {/* ── TOP BAR ── */}
        <div className="hero-topbar">
          <div className="hero-module-tag">
            <span className="hero-module-line" />
            MODULE 01
          </div>

          <div className="hero-status-card">
            <div className="hero-status-label">YOUR STATUS</div>
            <div className="hero-status-icon">🎩</div>
            <div className="hero-status-rank">EXPLORER</div>
          </div>
        </div>

        {/* ── TITLE AREA — upper 20–35% ── */}
        <div className="hero-title-area">

          <h1 className="hero-title">
            <div className="hero-title-line1">
              <span className="ht-white">INDIANA</span>
              <span className="ht-sep">&ensp;—&ensp;</span>
              <span className="ht-red">TREASURE</span>
            </div>
            <div className="hero-title-line2">
              <span className="ht-white">HUNT</span>
            </div>
          </h1>

          <p className="hero-subtitle">
            EXPLORE. SOLVE. DISCOVER. THE ADVENTURE AWAITS.
          </p>

        </div>

        {/* ── BODY — stretches to fill space; panel bottom-left, button bottom-right ── */}
        <div className="hero-body">

          <aside className="hero-left-panel">
            <div className="hero-panel-section">
              <div className="hero-panel-heading">OBJECTIVE</div>
              {OBJECTIVES.map(o => (
                <div key={o} className="hero-panel-item">›&nbsp;{o}</div>
              ))}
            </div>

            <div className="hero-panel-section">
              <div className="hero-panel-heading">EQUIPMENT</div>
              {EQUIPMENT.map(e => (
                <div key={e} className="hero-panel-item">›&nbsp;{e}</div>
              ))}
            </div>

            <div className="hero-panel-section">
              <div className="hero-panel-heading">PROGRESS</div>
              <div className="hero-panel-progress">00%</div>
            </div>
          </aside>

          <div className="hero-start-wrap">
            <button className="btn-start" onClick={onStartHunt}>
              START!
            </button>
          </div>

        </div>

        {/* ── FOOTER ── */}
        <footer className="hero-footer">
          <span className="hero-footer-left">
            ©IMPRESZIONS 2025. ALL RIGHTS RESERVED.
          </span>
          <span className="hero-footer-right">PRIVACY POLICY</span>
        </footer>

      </div>
    </div>
  )
}
