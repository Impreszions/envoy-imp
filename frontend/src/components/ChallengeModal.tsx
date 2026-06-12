import { useState, useEffect } from 'react'
import type { Challenge, ChallengeType } from '../data/mock'
import { api } from '../services/indianaApi'

interface Props {
  challenge:   Challenge
  onClose:     () => void
  onComplete:  (id: number, pointsAwarded?: number) => void
  sessionId?:  string | null   // if present, answers are verified via API
}

// ── QR grid generator ──────────────────────────────────────────
const QR_N = 21
function buildQR(): boolean[][] {
  const g: boolean[][] = Array.from({ length: QR_N }, () => Array(QR_N).fill(false))
  const finder = (r0: number, c0: number) => {
    for (let dr = 0; dr < 7; dr++)
      for (let dc = 0; dc < 7; dc++)
        g[r0 + dr][c0 + dc] =
          dr === 0 || dr === 6 || dc === 0 || dc === 6 ||
          (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4)
  }
  finder(0, 0); finder(0, 14); finder(14, 0)
  for (let r = 0; r < QR_N; r++)
    for (let c = 0; c < QR_N; c++) {
      if (g[r][c]) continue
      const inGuard = (r < 8 && c < 8) || (r < 8 && c > 12) || (r > 12 && c < 8)
      if (!inGuard) g[r][c] = ((r * 7 + c * 11 + r * c * 3) % 5) < 2
    }
  return g
}
const QR_GRID = buildQR()

const TYPE_LABEL: Record<ChallengeType, string> = {
  qr: 'QR SCAN', gps: 'GPS CHECK-IN', puzzle: 'PUZZLE',
  photo: 'PHOTO SUBMISSION', secret: 'SECRET CODE', boss: 'FINAL BOSS',
}

export default function ChallengeModal({ challenge, onClose, onComplete, sessionId }: Props) {
  const [answer,        setAnswer]        = useState('')
  const [error,         setError]         = useState('')
  const [success,       setSuccess]       = useState(false)
  const [loading,       setLoading]       = useState(false)
  const [apiPoints,     setApiPoints]     = useState<number | undefined>(undefined)
  const [photoUploaded, setPhotoUploaded] = useState(false)
  const [gpsChecked,    setGpsChecked]    = useState(false)

  // After showing success screen, notify parent and close
  useEffect(() => {
    if (!success) return
    const t = setTimeout(() => onComplete(challenge.id, apiPoints), 1800)
    return () => clearTimeout(t)
  }, [success, challenge.id, onComplete, apiPoints])

  // ── Decide whether to use the real API or the local mock fallback ──
  const useApi = !!(sessionId && challenge.apiId)

  const submitToApi = async (ans: string, gpsLat?: number, gpsLng?: number) => {
    if (!sessionId || !challenge.apiId) return
    setLoading(true)
    setError('')
    try {
      const result = await api.completeChallenge(sessionId, challenge.apiId, ans, gpsLat, gpsLng)
      if (result.success) {
        setApiPoints(result.pointsAwarded)
        setSuccess(true)
      } else if (result.locked) {
        setError('// CHALLENGE LOCKED — MAX ATTEMPTS REACHED')
      } else {
        const left = result.attemptsLeft != null
          ? ` — ${result.attemptsLeft} ATTEMPT${result.attemptsLeft !== 1 ? 'S' : ''} LEFT`
          : ''
        setError(`// INCORRECT${left}`)
      }
    } catch {
      setError('// SERVER ERROR — CHECK CONNECTION AND TRY AGAIN')
    } finally {
      setLoading(false)
    }
  }

  const submitLocal = (ans: string, correct: string) => {
    if (!ans.trim()) { setError('// ERROR: ANSWER REQUIRED'); return }
    if (ans.trim().toUpperCase() === correct.trim().toUpperCase()) {
      setError(''); setSuccess(true)
    } else {
      setError('// INCORRECT — TRY AGAIN')
    }
  }

  const handleTextSubmit = (ans: string, localAnswer: string, gpsLat?: number, gpsLng?: number) => {
    if (!ans.trim() && challenge.type !== 'gps') { setError('// ANSWER REQUIRED'); return }
    if (useApi) {
      void submitToApi(ans, gpsLat, gpsLng)
    } else {
      submitLocal(ans, localAnswer)
    }
  }

  // ── Completed view ────────────────────────────────────────────
  if (challenge.status === 'completed') {
    return (
      <div className="overlay" onClick={onClose}>
        <div className="modal" onClick={e => e.stopPropagation()}>
          <div className="modal-hd">
            <div className="modal-title">{challenge.title}</div>
            <button className="modal-x" onClick={onClose}>✕</button>
          </div>
          <div className="modal-meta">
            <span className={`type-badge type-${challenge.type}`}>{TYPE_LABEL[challenge.type]}</span>
            <span className="modal-pts">+{challenge.points}</span>
          </div>
          <div className="success-wrap">
            <span className="success-icon">✓</span>
            <div className="success-lbl">// MISSION COMPLETE</div>
            <div className="success-pts">+{challenge.points}</div>
            <div className="success-pts-label">POINTS AWARDED</div>
          </div>
        </div>
      </div>
    )
  }

  // ── Success screen ────────────────────────────────────────────
  if (success) {
    return (
      <div className="overlay" onClick={onClose}>
        <div className="modal" onClick={e => e.stopPropagation()}>
          <div className="success-wrap">
            <span className="success-icon">✓</span>
            <div className="success-lbl">// MISSION COMPLETE</div>
            <div className="success-pts">+{apiPoints ?? challenge.points}</div>
            <div className="success-pts-label">POINTS AWARDED</div>
          </div>
        </div>
      </div>
    )
  }

  // ── Main modal ────────────────────────────────────────────────
  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>

        <div className="modal-hd">
          <div className="modal-title">{challenge.title}</div>
          <button className="modal-x" onClick={onClose}>✕</button>
        </div>

        <div className="modal-meta">
          <span className={`type-badge type-${challenge.type}`}>{TYPE_LABEL[challenge.type]}</span>
          <span className="modal-pts">+{challenge.points}</span>
          {useApi && (
            <span style={{
              marginLeft: 'auto', fontSize: 10, fontFamily: "'JetBrains Mono',monospace",
              color: 'rgba(0,255,136,0.6)', letterSpacing: 1,
            }}>
              ● LIVE
            </span>
          )}
        </div>

        {challenge.type === 'boss' && (
          <div className="boss-header">
            <span className="boss-skull">💀</span>
            <span>FINAL CHALLENGE — ALL CLUES CONVERGE HERE</span>
          </div>
        )}

        <p className="modal-instr">{challenge.instruction}</p>

        {/* ── QR SCAN ── */}
        {challenge.type === 'qr' && (
          <div className="qr-wrap">
            <div className="qr-scanner-box">
              <div className="qr-scan-line" />
              <div className="qr-code" style={{ gridTemplateColumns: `repeat(${QR_N}, 7px)` }}>
                {QR_GRID.flat().map((on, i) => (
                  <div key={i} className="qr-cell"
                    style={{ width: 7, height: 7, background: on ? 'rgba(255,255,255,0.9)' : 'transparent' }}
                  />
                ))}
              </div>
            </div>
            <p className="qr-hint">// POSITION QR CODE IN FRAME</p>
            {useApi ? (
              // In live mode: QR token comes from scanning a real code.
              // For demo purposes we still offer the simulate button.
              <button
                className="btn-simulate"
                disabled={loading}
                onClick={() => void submitToApi('TOKEN-SUNWAY-001')}
              >
                {loading ? '// VERIFYING...' : '► SIMULATE SCAN'}
              </button>
            ) : (
              <button className="btn-simulate" onClick={() => setSuccess(true)}>
                ► SIMULATE SCAN
              </button>
            )}
          </div>
        )}

        {/* ── GPS CHECK-IN ── */}
        {challenge.type === 'gps' && (
          <div className="gps-wrap">
            <div className="gps-terminal">
              <div className="gps-terminal-label">// TARGET COORDINATES</div>
              <div className="gps-grid">
                <div className="gps-field">
                  <div className="gps-field-lbl">LATITUDE</div>
                  <div className="gps-field-val">{challenge.gpsCoords?.lat.toFixed(4)}°N</div>
                </div>
                <div className="gps-field">
                  <div className="gps-field-lbl">LONGITUDE</div>
                  <div className="gps-field-val">{challenge.gpsCoords?.lng.toFixed(4)}°E</div>
                </div>
                <div className="gps-field">
                  <div className="gps-field-lbl">LOCATION</div>
                  <div className="gps-field-val" style={{ fontSize: 11 }}>{challenge.location}</div>
                </div>
                <div className="gps-field">
                  <div className="gps-field-lbl">DISTANCE</div>
                  <div className="gps-field-val gps-distance">
                    {gpsChecked ? '0.0m' : '38.2m'}
                  </div>
                </div>
              </div>
              <div className="gps-radar">
                <div className="gps-radar-ring" />
                <div className="gps-radar-ring gps-radar-ring-2" />
                <div className={`gps-radar-dot ${gpsChecked ? 'gps-dot-in' : ''}`} />
              </div>
            </div>
            {!gpsChecked ? (
              <button className="btn-simulate" onClick={() => setGpsChecked(true)}>
                ► SIMULATE GPS APPROACH
              </button>
            ) : (
              <button
                className="btn-simulate"
                style={{ background: 'rgba(0,255,136,0.12)', borderColor: 'var(--green)', color: 'var(--green)' }}
                disabled={loading}
                onClick={() => {
                  if (useApi && challenge.gpsCoords) {
                    // Send simulated coordinates just inside the radius
                    void submitToApi('', challenge.gpsCoords.lat, challenge.gpsCoords.lng)
                  } else {
                    setSuccess(true)
                  }
                }}
              >
                {loading ? '// VERIFYING...' : '✓ CHECK IN — YOU ARE HERE'}
              </button>
            )}
            {error && <p className="err">{error}</p>}
          </div>
        )}

        {/* ── PUZZLE ── */}
        {challenge.type === 'puzzle' && (
          <>
            {challenge.hint && (
              <div className="hint-box">
                <span className="hint-label">HINT</span>
                {challenge.hint}
              </div>
            )}
            <input
              className={`puzzle-input${error ? ' bad' : ''}`}
              type="text"
              placeholder="TYPE ANSWER HERE..."
              value={answer}
              onChange={e => { setAnswer(e.target.value); setError('') }}
              onKeyDown={e => e.key === 'Enter' && handleTextSubmit(answer, challenge.puzzleAnswer ?? '')}
              disabled={loading}
              autoFocus
            />
            {error && <p className="err">{error}</p>}
            <button
              className="btn-submit"
              disabled={loading}
              onClick={() => handleTextSubmit(answer, challenge.puzzleAnswer ?? '')}
            >
              {loading ? '// VERIFYING...' : '► SUBMIT ANSWER'}
            </button>
          </>
        )}

        {/* ── PHOTO SUBMISSION ── */}
        {challenge.type === 'photo' && (
          <div className="photo-wrap">
            {!photoUploaded ? (
              <div className="photo-drop" onClick={() => setPhotoUploaded(true)}>
                <div className="photo-drop-icon">📸</div>
                <div className="photo-drop-text">CLICK TO UPLOAD PHOTO</div>
                <div className="photo-drop-sub">JPG / PNG / HEIC · MAX 10MB</div>
              </div>
            ) : (
              <div className="photo-preview">
                <div className="photo-preview-inner">
                  <span style={{ fontSize: 40 }}>🖼</span>
                  <div className="photo-preview-name">photo_evidence.jpg</div>
                  <div className="photo-preview-size">2.4 MB · READY</div>
                </div>
              </div>
            )}
            {photoUploaded && (
              <button
                className="btn-submit"
                style={{ marginTop: 12 }}
                disabled={loading}
                onClick={() => {
                  // Photo: any non-empty answer is accepted by the backend
                  if (useApi) {
                    void submitToApi('photo_submitted')
                  } else {
                    setSuccess(true)
                  }
                }}
              >
                {loading ? '// UPLOADING...' : '► SUBMIT PHOTO PROOF'}
              </button>
            )}
            {error && <p className="err">{error}</p>}
          </div>
        )}

        {/* ── SECRET CODE ── */}
        {challenge.type === 'secret' && (
          <>
            <div className="hint-box hint-box-amber">
              <span className="hint-label hint-label-amber">CLUE</span>
              Find the hidden message on the east corridor mural.
            </div>
            <input
              className={`puzzle-input${error ? ' bad' : ''}`}
              type="text"
              placeholder="ENTER SECRET CODE..."
              value={answer}
              onChange={e => { setAnswer(e.target.value.toUpperCase()); setError('') }}
              onKeyDown={e => e.key === 'Enter' && handleTextSubmit(answer, challenge.secretCode ?? '')}
              style={{ letterSpacing: 5, textAlign: 'center' }}
              disabled={loading}
              autoFocus
            />
            {error && <p className="err">{error}</p>}
            <button
              className="btn-submit"
              disabled={loading}
              onClick={() => handleTextSubmit(answer, challenge.secretCode ?? '')}
            >
              {loading ? '// VERIFYING...' : '► SUBMIT CODE'}
            </button>
          </>
        )}

        {/* ── FINAL BOSS ── */}
        {challenge.type === 'boss' && (
          <>
            <div className="boss-clues">
              <div className="boss-clue-label">// COMBINE ALL PREVIOUS CLUES TO FIND THE ANSWER</div>
              <div className="boss-clue-row"><span>CLUE 1 — QR TOKEN:</span><span>INDIA_</span></div>
              <div className="boss-clue-row"><span>CLUE 2 — GPS WORD:</span><span>_NA</span></div>
              <div className="boss-clue-row"><span>CLUE 3 — CIPHER:</span><span>TREA____</span></div>
            </div>
            <input
              className={`puzzle-input${error ? ' bad' : ''}`}
              type="text"
              placeholder="THE FINAL ANSWER..."
              value={answer}
              onChange={e => { setAnswer(e.target.value); setError('') }}
              onKeyDown={e => e.key === 'Enter' && handleTextSubmit(answer, challenge.puzzleAnswer ?? '')}
              style={{ letterSpacing: 4, textAlign: 'center', fontSize: 18 }}
              disabled={loading}
              autoFocus
            />
            {error && <p className="err">{error}</p>}
            <button
              className="btn-submit btn-boss"
              disabled={loading}
              onClick={() => handleTextSubmit(answer, challenge.puzzleAnswer ?? '')}
            >
              {loading ? '// VERIFYING...' : '► CLAIM THE TREASURE'}
            </button>
          </>
        )}

      </div>
    </div>
  )
}
