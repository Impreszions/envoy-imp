import { useState, useEffect } from 'react'
import type { Reward, RewardStatus } from '../data/mock'
import { api, type ApiReward } from '../services/indianaApi'

interface Props {
  earnedPoints: number
  rewards:      Reward[]     // mock fallback data
  huntId:       string | null
  sessionId:    string | null
  totalPoints:  number
}

const REWARD_ICONS: Record<ApiReward['type'], string> = {
  voucher:     '💵',
  coupon:      '🎟️',
  badge:       '🏅',
  certificate: '📜',
  lucky_draw:  '🎰',
  physical:    '🏆',
}

export default function RewardsPage({ earnedPoints, rewards, huntId, sessionId, totalPoints }: Props) {
  const [apiRewards,  setApiRewards]  = useState<ApiReward[] | null>(null)
  const [claimCodes,  setClaimCodes]  = useState<Record<string, string>>({})
  const [claiming,    setClaiming]    = useState<string | null>(null)
  const [claimError,  setClaimError]  = useState('')

  // For mock fallback
  const [claimed, setClaimed] = useState<Set<number>>(
    new Set(rewards.filter(r => r.status === 'claimed').map(r => r.id))
  )

  useEffect(() => {
    if (!huntId) return
    api.getRewards(huntId)
      .then(data => setApiRewards(data))
      .catch(() => setApiRewards(null))
  }, [huntId])

  // ── API-mode claim ─────────────────────────────────────────────
  const claimApiReward = async (rewardId: string) => {
    if (!sessionId) { setClaimError('Join a hunt first to claim rewards.'); return }
    setClaiming(rewardId)
    setClaimError('')
    try {
      const result = await api.claimReward(rewardId, sessionId)
      setClaimCodes(prev => ({ ...prev, [rewardId]: result.code }))
    } catch (e) {
      setClaimError((e as Error).message)
    } finally {
      setClaiming(null)
    }
  }

  const getApiStatus = (r: ApiReward): RewardStatus => {
    if (r.claimedBySessionIds.includes(sessionId ?? '') || claimCodes[r.id]) return 'claimed'
    if (earnedPoints >= r.pointsRequired) return 'available'
    return 'locked'
  }

  // ── Mock-mode claim ────────────────────────────────────────────
  const claimMockReward = (id: number) => {
    setClaimed(prev => new Set([...prev, id]))
  }

  const getMockStatus = (r: Reward): RewardStatus => {
    if (claimed.has(r.id))                  return 'claimed'
    if (earnedPoints >= r.pointsRequired)   return 'available'
    return 'locked'
  }

  // ── Render with API data ───────────────────────────────────────
  if (apiRewards !== null) {
    const nextLocked = apiRewards.find(r => getApiStatus(r) === 'locked')
    const pctToNext  = nextLocked
      ? Math.min(100, Math.round((earnedPoints / nextLocked.pointsRequired) * 100))
      : 100

    return (
      <div className="rw-page">

        <div className="rw-header">
          <div>
            <div className="rw-brand">INDIANA TREASURE HUNT</div>
            <h1 className="rw-title">
              <span style={{ color: 'var(--white)' }}>REWARD</span>
              <span style={{ color: 'var(--red)', textShadow: '0 0 24px rgba(255,0,0,0.5)' }}>S</span>
            </h1>
            <p className="rw-sub">COMPLETE MISSIONS TO UNLOCK EXCLUSIVE REWARDS</p>
          </div>
          <div className="rw-score-card">
            <div className="hero-status-label">YOUR SCORE</div>
            <div className="rw-score-val">{earnedPoints}</div>
            <div className="hero-status-label">/ {totalPoints} PTS</div>
          </div>
        </div>

        {nextLocked && (
          <div className="rw-next-section">
            <div className="rw-next-label">
              <span>NEXT REWARD: {nextLocked.name}</span>
              <span>{earnedPoints} / {nextLocked.pointsRequired} PTS</span>
            </div>
            <div className="rw-progress-track">
              <div className="rw-progress-fill" style={{ width: `${pctToNext}%` }} />
            </div>
          </div>
        )}

        {claimError && (
          <div className="api-error-banner" style={{ margin: '0 0 16px' }}>
            // {claimError}
          </div>
        )}

        {apiRewards.length === 0 ? (
          <div className="adm-empty">// NO REWARDS HAVE BEEN CONFIGURED FOR THIS HUNT YET</div>
        ) : (
          <div className="rw-grid">
            {apiRewards.map(r => {
              const st   = getApiStatus(r)
              const icon = REWARD_ICONS[r.type] ?? '🎁'
              const code = claimCodes[r.id]
              return (
                <div key={r.id} className={`rw-card rw-card-${st}`}>
                  {st === 'locked' && (
                    <div className="rw-lock-overlay">
                      <span className="rw-lock-icon">🔒</span>
                      <div className="rw-lock-pts">{r.pointsRequired} PTS REQUIRED</div>
                    </div>
                  )}
                  <span className="reward-icon">{icon}</span>
                  <div className="reward-name">{r.name}</div>
                  <div className="reward-desc">{r.description}</div>
                  <div className="rw-card-footer">
                    {st === 'claimed' && (
                      <>
                        <div className="rw-code-box">{code ?? r.code ?? '—'}</div>
                        <div className="rw-claimed-label">✓ CLAIMED</div>
                      </>
                    )}
                    {st === 'available' && (
                      <button
                        className="rw-claim-btn"
                        disabled={claiming === r.id}
                        onClick={() => void claimApiReward(r.id)}
                      >
                        {claiming === r.id ? 'CLAIMING...' : 'CLAIM REWARD'}
                      </button>
                    )}
                    {st === 'locked' && (
                      <div className="rw-pts-needed">
                        {r.pointsRequired - earnedPoints} PTS AWAY
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}

        <footer className="footer">
          <span className="footer-left">© IMPRESZIONS 2025. ALL RIGHTS RESERVED.</span>
          <span className="footer-right">INDIANA MODULE</span>
        </footer>
      </div>
    )
  }

  // ── Render with MOCK fallback data ─────────────────────────────
  const nextLocked = rewards.find(r => getMockStatus(r) === 'locked')
  const pctToNext  = nextLocked
    ? Math.min(100, Math.round((earnedPoints / nextLocked.pointsRequired) * 100))
    : 100

  return (
    <div className="rw-page">

      <div className="rw-header">
        <div>
          <div className="rw-brand">INDIANA TREASURE HUNT</div>
          <h1 className="rw-title">
            <span style={{ color: 'var(--white)' }}>REWARD</span>
            <span style={{ color: 'var(--red)', textShadow: '0 0 24px rgba(255,0,0,0.5)' }}>S</span>
          </h1>
          <p className="rw-sub">COMPLETE MISSIONS TO UNLOCK EXCLUSIVE REWARDS</p>
        </div>
        <div className="rw-score-card">
          <div className="hero-status-label">YOUR SCORE</div>
          <div className="rw-score-val">{earnedPoints}</div>
          <div className="hero-status-label">/ {totalPoints} PTS</div>
        </div>
      </div>

      {nextLocked && (
        <div className="rw-next-section">
          <div className="rw-next-label">
            <span>NEXT REWARD: {nextLocked.name}</span>
            <span>{earnedPoints} / {nextLocked.pointsRequired} PTS</span>
          </div>
          <div className="rw-progress-track">
            <div className="rw-progress-fill" style={{ width: `${pctToNext}%` }} />
          </div>
        </div>
      )}

      <div className="rw-grid">
        {rewards.map(r => {
          const st = getMockStatus(r)
          return (
            <div key={r.id} className={`rw-card rw-card-${st}`}>
              {st === 'locked' && (
                <div className="rw-lock-overlay">
                  <span className="rw-lock-icon">🔒</span>
                  <div className="rw-lock-pts">{r.pointsRequired} PTS REQUIRED</div>
                </div>
              )}
              <span className="reward-icon">{r.icon}</span>
              <div className="reward-name">{r.name}</div>
              <div className="reward-desc">{r.desc}</div>
              <div className="rw-card-footer">
                {st === 'claimed' && (
                  <>
                    <div className="rw-code-box">{r.code}</div>
                    <div className="rw-claimed-label">✓ CLAIMED</div>
                  </>
                )}
                {st === 'available' && (
                  <button className="rw-claim-btn" onClick={() => claimMockReward(r.id)}>
                    CLAIM REWARD
                  </button>
                )}
                {st === 'locked' && (
                  <div className="rw-pts-needed">
                    {r.pointsRequired - earnedPoints} PTS AWAY
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>

      <footer className="footer">
        <span className="footer-left">© IMPRESZIONS 2025. ALL RIGHTS RESERVED.</span>
        <span className="footer-right">INDIANA MODULE</span>
      </footer>

    </div>
  )
}
