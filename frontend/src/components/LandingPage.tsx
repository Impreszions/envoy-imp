import { useState } from 'react'

interface Props {
  onEnter:      (name: string, email: string) => Promise<void>
  onAdmin:      () => void
  loading:      boolean
  error:        string
  onClearError: () => void
}

const OBJECTIVES = ['FIND THE HIDDEN TREASURE', 'SOLVE THE CLUES', 'BEAT THE LEADERBOARD']
const EQUIPMENT  = ['QR SCANNER', 'GPS TRACKER', 'CIPHER KEY', 'COURAGE']

export default function LandingPage({ onEnter, onAdmin, loading, error, onClearError }: Props) {
  const [showReg,   setShowReg]   = useState(false)
  const [name,      setName]      = useState('')
  const [email,     setEmail]     = useState('')
  const [localErr,  setLocalErr]  = useState('')

  const handleSubmit = async () => {
    if (!name.trim())  { setLocalErr('OPERATIVE NAME IS REQUIRED'); return }
    if (!email.trim()) { setLocalErr('EMAIL ADDRESS IS REQUIRED');  return }
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    if (!emailOk)      { setLocalErr('INVALID EMAIL FORMAT');       return }
    setLocalErr('')
    await onEnter(name.trim(), email.trim())
  }

  const handleCancel = () => {
    setShowReg(false)
    setName('')
    setEmail('')
    setLocalErr('')
    onClearError()
  }

  const displayError = localErr || error

  return (
    <div className="hero-page">
      <div className="hero-inner">

        {/* ── TOP BAR ── */}
        <div className="hero-topbar">
          <div className="hero-module-tag">
            <span className="hero-module-line" />
            MODULE 01 — INDIANA
          </div>
          <div className="hero-status-card">
            <div className="hero-status-label">YOUR STATUS</div>
            <div className="hero-status-icon">🎩</div>
            <div className="hero-status-rank">EXPLORER</div>
          </div>
        </div>

        {/* ── TITLE AREA ── */}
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
            EXPLORE. SOLVE. DISCOVER.&nbsp;&nbsp;THE ADVENTURE AWAITS.
          </p>
        </div>

        {/* ── BODY ── */}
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
              <div className="hero-panel-heading">MISSIONS</div>
              <div className="hero-panel-progress">06</div>
            </div>
          </aside>

          {/* ── RIGHT SIDE: BUTTONS or REGISTRATION FORM ── */}
          <div className="hero-start-wrap" style={{ flexDirection: 'column', gap: 12, alignItems: 'flex-end' }}>

            {!showReg ? (
              <>
                <button className="btn-start" onClick={() => setShowReg(true)}>
                  START HUNT
                </button>
                <button className="btn-start-ghost" onClick={onAdmin}>
                  ADMIN PORTAL
                </button>
              </>
            ) : (
              <div className="reg-panel">
                <div className="reg-title">// REGISTER OPERATIVE</div>
                <p className="reg-sub">Enter your details to join the hunt.</p>

                <div className="reg-field">
                  <label className="reg-label">OPERATIVE NAME</label>
                  <input
                    className="reg-input"
                    placeholder="Your full name"
                    value={name}
                    onChange={e => { setName(e.target.value); setLocalErr('') }}
                    onKeyDown={e => e.key === 'Enter' && handleSubmit()}
                    disabled={loading}
                    autoFocus
                  />
                </div>

                <div className="reg-field">
                  <label className="reg-label">CONTACT EMAIL</label>
                  <input
                    className="reg-input"
                    type="email"
                    placeholder="your@email.com"
                    value={email}
                    onChange={e => { setEmail(e.target.value); setLocalErr(''); onClearError() }}
                    onKeyDown={e => e.key === 'Enter' && handleSubmit()}
                    disabled={loading}
                  />
                </div>

                {displayError && (
                  <div className="reg-error">// {displayError}</div>
                )}

                <div className="reg-actions">
                  <button
                    className="btn-start"
                    style={{ fontSize: 13, padding: '12px 24px' }}
                    onClick={handleSubmit}
                    disabled={loading}
                  >
                    {loading ? 'CONNECTING...' : 'ENTER THE HUNT ›'}
                  </button>
                  <button
                    className="btn-start-ghost"
                    style={{ fontSize: 12, padding: '10px 20px' }}
                    onClick={handleCancel}
                    disabled={loading}
                  >
                    CANCEL
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── FOOTER ── */}
        <footer className="hero-footer">
          <span className="hero-footer-left">©IMPRESZIONS 2025. ALL RIGHTS RESERVED.</span>
          <span className="hero-footer-right">PRIVACY POLICY</span>
        </footer>

      </div>
    </div>
  )
}
