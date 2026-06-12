import { useState, useEffect } from 'react'
import { api, type ApiHunt } from '../../services/indianaApi'

const STATUS_CLASS: Record<string, string> = {
  draft:     'badge-draft',
  published: 'badge-published',
  active:    'badge-published',
  closed:    'badge-closed',
  completed: 'badge-closed',
  archived:  'badge-closed',
}

const STATUS_LABEL: Record<string, string> = {
  draft:     'DRAFT',
  published: 'LIVE',
  active:    'ACTIVE',
  closed:    'CLOSED',
  completed: 'DONE',
  archived:  'ARCHIVED',
}

export default function AdminHunts() {
  const [hunts,    setHunts]    = useState<ApiHunt[]>([])
  const [loading,  setLoading]  = useState(true)
  const [apiError, setApiError] = useState('')
  const [saving,   setSaving]   = useState(false)
  const [actionMsg, setActionMsg] = useState('')

  const [showForm,  setShowForm]  = useState(false)
  const [formTitle, setFormTitle] = useState('')
  const [formDesc,  setFormDesc]  = useState('')

  // Load hunts on mount
  useEffect(() => {
    api.getHunts()
      .then(data => setHunts(data))
      .catch(() => setApiError('Could not connect to API. Is the backend running?'))
      .finally(() => setLoading(false))
  }, [])

  const flash = (msg: string) => {
    setActionMsg(msg)
    setTimeout(() => setActionMsg(''), 3000)
  }

  const handleCreate = async () => {
    if (!formTitle.trim()) { setApiError('Hunt name is required.'); return }
    setSaving(true)
    setApiError('')
    try {
      const hunt = await api.createHunt(formTitle.trim(), formDesc.trim() || formTitle.trim())
      setHunts(prev => [hunt, ...prev])
      setShowForm(false)
      setFormTitle('')
      setFormDesc('')
      flash('// HUNT CREATED')
    } catch (e) {
      setApiError((e as Error).message)
    } finally {
      setSaving(false)
    }
  }

  const handlePublish = async (huntId: string) => {
    try {
      const updated = await api.publishHunt(huntId)
      setHunts(prev => prev.map(h => h.id === huntId ? updated : h))
      flash('// HUNT PUBLISHED — NOW LIVE')
    } catch (e) {
      setApiError((e as Error).message)
    }
  }

  const handleClose = async (huntId: string) => {
    try {
      const updated = await api.closeHunt(huntId)
      setHunts(prev => prev.map(h => h.id === huntId ? updated : h))
      flash('// HUNT CLOSED')
    } catch (e) {
      setApiError((e as Error).message)
    }
  }

  return (
    <div className="adm-page">

      <div className="adm-header">
        <div>
          <div className="adm-eyebrow"><span className="adm-badge">ADMIN</span> HUNT MANAGEMENT</div>
          <h1 className="adm-title">HUNTS</h1>
          <p className="adm-sub">Create, configure, and manage treasure hunt events.</p>
        </div>
        <button className="adm-primary-btn" onClick={() => { setShowForm(s => !s); setApiError('') }}>
          {showForm ? '✕ CANCEL' : '+ CREATE HUNT'}
        </button>
      </div>

      {/* ── STATUS MESSAGES ── */}
      {apiError && (
        <div className="api-error-banner">// ERROR: {apiError}</div>
      )}
      {actionMsg && (
        <div className="api-success-banner">{actionMsg}</div>
      )}

      {/* ── CREATE FORM ── */}
      {showForm && (
        <div className="adm-form-panel">
          <div className="adm-section-title">// NEW HUNT</div>
          <div className="adm-form-grid">
            <div className="adm-form-field">
              <label className="adm-label">HUNT NAME *</label>
              <input
                className="adm-input"
                placeholder="e.g. MID VALLEY EXPLORER"
                value={formTitle}
                onChange={e => setFormTitle(e.target.value)}
              />
            </div>
            <div className="adm-form-field">
              <label className="adm-label">DESCRIPTION</label>
              <input
                className="adm-input"
                placeholder="Brief description of the hunt..."
                value={formDesc}
                onChange={e => setFormDesc(e.target.value)}
              />
            </div>
          </div>
          <div className="adm-form-actions">
            <button
              className="adm-primary-btn"
              onClick={handleCreate}
              disabled={saving}
            >
              {saving ? 'SAVING...' : 'SAVE AS DRAFT'}
            </button>
          </div>
        </div>
      )}

      {/* ── HUNT TABLE ── */}
      <div className="adm-section">
        <div className="adm-section-title">
          // ALL HUNTS ({loading ? '...' : hunts.length})
        </div>

        {loading ? (
          <div className="adm-loading">// LOADING HUNTS...</div>
        ) : hunts.length === 0 && !apiError ? (
          <div className="adm-empty">// NO HUNTS YET — CREATE YOUR FIRST HUNT ABOVE</div>
        ) : (
          <div className="tbl-wrap">
            <table className="tbl">
              <thead>
                <tr>
                  <th>HUNT NAME</th>
                  <th>STATUS</th>
                  <th>CHALLENGES</th>
                  <th>CREATED</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {hunts.map(h => (
                  <tr key={h.id}>
                    <td className="tbl-name">{h.title}</td>
                    <td>
                      <span className={`hunt-status-badge ${STATUS_CLASS[h.status] ?? 'badge-draft'}`}>
                        {STATUS_LABEL[h.status] ?? h.status.toUpperCase()}
                      </span>
                    </td>
                    <td>{h.clueIds.length}</td>
                    <td className="tbl-mono">
                      {new Date(h.createdAt).toLocaleDateString('en-MY')}
                    </td>
                    <td>
                      <div className="tbl-actions">
                        {h.status === 'draft' && (
                          <button
                            className="btn-tbl btn-tbl-green"
                            onClick={() => void handlePublish(h.id)}
                          >
                            PUBLISH
                          </button>
                        )}
                        {(h.status === 'published' || h.status === 'active') && (
                          <button
                            className="btn-tbl btn-tbl-amber"
                            onClick={() => void handleClose(h.id)}
                          >
                            CLOSE
                          </button>
                        )}
                        <button
                          className="btn-tbl"
                          title={`ID: ${h.id}`}
                        >
                          ID
                        </button>
                      </div>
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
