import { useState, useEffect } from 'react'
import { api, type ApiHunt, type ApiClue } from '../../services/indianaApi'

type ClueType = ApiClue['type']

const TYPE_LABEL: Record<ClueType, string> = {
  qr:          'QR SCAN',
  gps:         'GPS',
  puzzle:      'PUZZLE',
  photo:       'PHOTO',
  secret_code: 'SECRET',
  final_boss:  'FINAL BOSS',
}

const TYPE_CLASS: Record<ClueType, string> = {
  qr:          'type-qr',
  gps:         'type-gps',
  puzzle:      'type-puzzle',
  photo:       'type-photo',
  secret_code: 'type-secret',
  final_boss:  'type-boss',
}

const TYPE_ICON: Record<ClueType, string> = {
  qr: '📱', gps: '🛰', puzzle: '🔐', photo: '📸', secret_code: '🔑', final_boss: '💀',
}

// Types that require an answer field
const ANSWER_TYPES: ClueType[] = ['qr', 'puzzle', 'secret_code', 'final_boss']

export default function AdminChallenges() {
  const [hunts,           setHunts]           = useState<ApiHunt[]>([])
  const [selectedHuntId,  setSelectedHuntId]  = useState<string | null>(null)
  const [challenges,      setChallenges]      = useState<ApiClue[]>([])
  const [loadingHunts,    setLoadingHunts]    = useState(true)
  const [loadingClues,    setLoadingClues]    = useState(false)
  const [apiError,        setApiError]        = useState('')
  const [actionMsg,       setActionMsg]       = useState('')
  const [saving,          setSaving]          = useState(false)
  const [showAddForm,     setShowAddForm]     = useState(false)

  // Form fields
  const [formTitle,   setFormTitle]   = useState('')
  const [formType,    setFormType]    = useState<ClueType>('qr')
  const [formPoints,  setFormPoints]  = useState('100')
  const [formOrder,   setFormOrder]   = useState('1')
  const [formDesc,    setFormDesc]    = useState('')
  const [formAnswer,  setFormAnswer]  = useState('')
  const [formGpsLat,  setFormGpsLat]  = useState('')
  const [formGpsLng,  setFormGpsLng]  = useState('')
  const [formGpsRad,  setFormGpsRad]  = useState('50')

  // Load hunts on mount
  useEffect(() => {
    api.getHunts()
      .then(data => {
        setHunts(data)
        if (data.length > 0) setSelectedHuntId(data[0].id)
      })
      .catch(() => setApiError('Could not connect to API. Is the backend running?'))
      .finally(() => setLoadingHunts(false))
  }, [])

  // Load challenges when hunt selection changes
  useEffect(() => {
    if (!selectedHuntId) return
    setLoadingClues(true)
    setApiError('')
    api.getChallenges(selectedHuntId)
      .then(data => {
        setChallenges(data.sort((a, b) => a.order - b.order))
        // Auto-set the next order number
        setFormOrder(String(data.length + 1))
      })
      .catch(() => setApiError('Failed to load challenges for this hunt.'))
      .finally(() => setLoadingClues(false))
  }, [selectedHuntId])

  const flash = (msg: string) => {
    setActionMsg(msg)
    setTimeout(() => setActionMsg(''), 3000)
  }

  const resetForm = () => {
    setFormTitle('')
    setFormType('qr')
    setFormPoints('100')
    setFormOrder(String(challenges.length + 2))
    setFormDesc('')
    setFormAnswer('')
    setFormGpsLat('')
    setFormGpsLng('')
    setFormGpsRad('50')
  }

  const handleCreate = async () => {
    if (!selectedHuntId) return
    if (!formTitle.trim()) { setApiError('Challenge title is required.'); return }
    if (ANSWER_TYPES.includes(formType) && !formAnswer.trim()) {
      setApiError('Answer is required for this challenge type.')
      return
    }
    if (formType === 'gps' && (!formGpsLat || !formGpsLng)) {
      setApiError('GPS latitude and longitude are required.')
      return
    }

    setSaving(true)
    setApiError('')
    try {
      const clue = await api.createChallenge({
        huntId:           selectedHuntId,
        title:            formTitle.trim(),
        description:      formDesc.trim() || formTitle.trim(),
        type:             formType,
        answer:           formAnswer.trim(),
        points:           parseInt(formPoints) || 100,
        order:            parseInt(formOrder) || challenges.length + 1,
        gpsLat:           formType === 'gps' ? parseFloat(formGpsLat) : undefined,
        gpsLng:           formType === 'gps' ? parseFloat(formGpsLng) : undefined,
        gpsRadiusMeters:  formType === 'gps' ? parseInt(formGpsRad) : undefined,
      })
      setChallenges(prev => [...prev, clue].sort((a, b) => a.order - b.order))
      setShowAddForm(false)
      resetForm()
      flash('// CHALLENGE CREATED')
    } catch (e) {
      setApiError((e as Error).message)
    } finally {
      setSaving(false)
    }
  }

  const selectedHunt = hunts.find(h => h.id === selectedHuntId)

  return (
    <div className="adm-page">

      <div className="adm-header">
        <div>
          <div className="adm-eyebrow"><span className="adm-badge">ADMIN</span> CHALLENGE MANAGEMENT</div>
          <h1 className="adm-title">CHALLENGES</h1>
          <p className="adm-sub">Configure missions, set points, generate QR codes.</p>
        </div>
        <button
          className="adm-primary-btn"
          disabled={!selectedHuntId}
          onClick={() => { setShowAddForm(s => !s); setApiError('') }}
        >
          {showAddForm ? '✕ CANCEL' : '+ ADD CHALLENGE'}
        </button>
      </div>

      {/* ── STATUS MESSAGES ── */}
      {apiError && (
        <div className="api-error-banner">// ERROR: {apiError}</div>
      )}
      {actionMsg && (
        <div className="api-success-banner">{actionMsg}</div>
      )}

      {/* ── HUNT SELECTOR ── */}
      <div className="adm-hunt-selector">
        <span className="adm-label" style={{ marginRight: 12 }}>SELECT HUNT:</span>
        {loadingHunts ? (
          <span className="adm-label" style={{ opacity: 0.5 }}>LOADING...</span>
        ) : hunts.length === 0 ? (
          <span className="adm-label" style={{ opacity: 0.5 }}>NO HUNTS — CREATE ONE IN HUNT MANAGEMENT</span>
        ) : (
          hunts.map(h => (
            <button
              key={h.id}
              className={`adm-hunt-tab${selectedHuntId === h.id ? ' adm-hunt-tab-active' : ''}`}
              onClick={() => { setSelectedHuntId(h.id); setShowAddForm(false) }}
            >
              {h.title}
            </button>
          ))
        )}
      </div>

      {/* ── ADD FORM ── */}
      {showAddForm && selectedHuntId && (
        <div className="adm-form-panel">
          <div className="adm-section-title">// NEW CHALLENGE</div>
          <div className="adm-form-grid">

            <div className="adm-form-field">
              <label className="adm-label">CHALLENGE TITLE *</label>
              <input
                className="adm-input"
                placeholder="e.g. Secret Garden QR"
                value={formTitle}
                onChange={e => setFormTitle(e.target.value)}
              />
            </div>

            <div className="adm-form-field">
              <label className="adm-label">TYPE *</label>
              <select
                className="adm-input adm-select"
                value={formType}
                onChange={e => setFormType(e.target.value as ClueType)}
              >
                <option value="qr">QR SCAN</option>
                <option value="gps">GPS CHECK-IN</option>
                <option value="puzzle">PUZZLE</option>
                <option value="photo">PHOTO SUBMISSION</option>
                <option value="secret_code">SECRET CODE</option>
                <option value="final_boss">FINAL BOSS</option>
              </select>
            </div>

            <div className="adm-form-field">
              <label className="adm-label">POINTS</label>
              <input
                className="adm-input"
                type="number"
                min="1"
                value={formPoints}
                onChange={e => setFormPoints(e.target.value)}
              />
            </div>

            <div className="adm-form-field">
              <label className="adm-label">ORDER</label>
              <input
                className="adm-input"
                type="number"
                min="1"
                value={formOrder}
                onChange={e => setFormOrder(e.target.value)}
              />
            </div>

            <div className="adm-form-field" style={{ gridColumn: '1 / -1' }}>
              <label className="adm-label">DESCRIPTION / INSTRUCTION</label>
              <input
                className="adm-input"
                placeholder="What the player needs to do..."
                value={formDesc}
                onChange={e => setFormDesc(e.target.value)}
              />
            </div>

            {/* Answer field — only for types that need it */}
            {ANSWER_TYPES.includes(formType) && (
              <div className="adm-form-field" style={{ gridColumn: '1 / -1' }}>
                <label className="adm-label">CORRECT ANSWER *</label>
                <input
                  className="adm-input"
                  placeholder={
                    formType === 'qr'         ? 'e.g. TOKEN-SUNWAY-001' :
                    formType === 'secret_code' ? 'e.g. ENVOY2025' :
                    'The answer players must enter'
                  }
                  value={formAnswer}
                  onChange={e => setFormAnswer(e.target.value)}
                />
              </div>
            )}

            {/* GPS fields — only for GPS type */}
            {formType === 'gps' && (
              <>
                <div className="adm-form-field">
                  <label className="adm-label">GPS LATITUDE *</label>
                  <input
                    className="adm-input"
                    type="number"
                    step="0.0001"
                    placeholder="e.g. 3.1569"
                    value={formGpsLat}
                    onChange={e => setFormGpsLat(e.target.value)}
                  />
                </div>
                <div className="adm-form-field">
                  <label className="adm-label">GPS LONGITUDE *</label>
                  <input
                    className="adm-input"
                    type="number"
                    step="0.0001"
                    placeholder="e.g. 101.7123"
                    value={formGpsLng}
                    onChange={e => setFormGpsLng(e.target.value)}
                  />
                </div>
                <div className="adm-form-field">
                  <label className="adm-label">RADIUS (METRES)</label>
                  <input
                    className="adm-input"
                    type="number"
                    min="10"
                    value={formGpsRad}
                    onChange={e => setFormGpsRad(e.target.value)}
                  />
                </div>
              </>
            )}

          </div>
          <div className="adm-form-actions">
            <button
              className="adm-primary-btn"
              onClick={() => void handleCreate()}
              disabled={saving}
            >
              {saving ? 'SAVING...' : 'SAVE CHALLENGE'}
            </button>
          </div>
        </div>
      )}

      {/* ── CHALLENGE TABLE ── */}
      <div className="adm-section">
        <div className="adm-section-title">
          // CHALLENGES — {selectedHunt?.title ?? 'SELECT A HUNT'} ({loadingClues ? '...' : challenges.length})
        </div>

        {loadingClues ? (
          <div className="adm-loading">// LOADING CHALLENGES...</div>
        ) : !selectedHuntId ? (
          <div className="adm-empty">// SELECT A HUNT ABOVE TO VIEW ITS CHALLENGES</div>
        ) : challenges.length === 0 ? (
          <div className="adm-empty">// NO CHALLENGES YET — ADD ONE ABOVE</div>
        ) : (
          <div className="tbl-wrap">
            <table className="tbl">
              <thead>
                <tr>
                  <th>#</th>
                  <th>TYPE</th>
                  <th>CHALLENGE NAME</th>
                  <th>DESCRIPTION</th>
                  <th>POINTS</th>
                  <th>GPS</th>
                </tr>
              </thead>
              <tbody>
                {challenges.map(c => (
                  <tr key={c.id}>
                    <td className="tbl-mono tbl-dim">{String(c.order).padStart(2, '0')}</td>
                    <td>
                      <span className={`type-badge ${TYPE_CLASS[c.type]}`}>
                        {TYPE_ICON[c.type]} {TYPE_LABEL[c.type]}
                      </span>
                    </td>
                    <td className="tbl-name">{c.title}</td>
                    <td className="tbl-dim" style={{ maxWidth: 200, fontSize: 11 }}>
                      {c.description}
                    </td>
                    <td>
                      <span className="tbl-pts">{c.points}</span>
                    </td>
                    <td className="tbl-mono tbl-dim" style={{ fontSize: 10 }}>
                      {c.gpsLat != null
                        ? `${c.gpsLat.toFixed(4)}, ${c.gpsLng?.toFixed(4)}`
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <footer className="footer">
        <span className="footer-left">© IMPRESZIONS 2025 — ADMIN CONSOLE</span>
        <span className="footer-right">INDIANA v2.0</span>
      </footer>

    </div>
  )
}
