import { useState, useEffect } from 'react'
import { PLAYERS, TEAMS } from '../data/mock'
import { api, type ApiLeaderboardEntry } from '../services/indianaApi'

interface Props {
  earnedPoints: number
  huntId:       string | null
  playerName:   string
}

type Tab = 'individual' | 'team'

const ROW_CLASS  = ['top1', 'top2', 'top3', '']
const RANK_CLASS = ['r1',   'r2',   'r3',   '']

export default function LeaderboardPage({ earnedPoints, huntId, playerName }: Props) {
  const [tab,        setTab]        = useState<Tab>('individual')
  const [apiEntries, setApiEntries] = useState<ApiLeaderboardEntry[] | null>(null)
  const [loading,    setLoading]    = useState(false)

  useEffect(() => {
    if (!huntId) return
    setLoading(true)
    api.getLeaderboard(huntId)
      .then(data => setApiEntries(data))
      .catch(() => setApiEntries(null))   // silently fall back to mock
      .finally(() => setLoading(false))
  }, [huntId])

  // Build the individual list — prefer live API data, fall back to mock
  const players = apiEntries
    ? apiEntries.map((e, i) => ({
        id:             e.sessionId,
        rank:           e.rank ?? i + 1,
        name:           e.playerName,
        avatar:         e.playerName.slice(0, 2).toUpperCase(),
        score:          e.totalPoints,
        completedCount: e.completedClues,
        isMe:           e.playerName.toUpperCase().replace(/\s+/g, '_') === playerName,
      }))
    : PLAYERS
        .map(p => p.isMe ? { ...p, score: earnedPoints } : p)
        .sort((a, b) => b.score - a.score)
        .map((p, i) => ({ ...p, rank: i + 1 }))

  const teams = [...TEAMS].sort((a, b) => b.score - a.score)

  return (
    <div className="lb-page">
      <div className="lb-inner">

        {/* ── HEADER ── */}
        <div className="lb-page-header">
          <div>
            <div className="lb-brand">INDIANA TREASURE HUNT</div>
            <h1 className="lb-page-title">
              <span className="lb-title-white">LEADER</span>
              <span className="lb-title-red">BOARD</span>
            </h1>
          </div>
          <div className="lb-live-badge">
            <span className="lb-live-dot" />
            {apiEntries ? 'LIVE' : 'DEMO'}
          </div>
        </div>

        {/* ── TABS ── */}
        <div className="lb-tabs">
          <button
            className={`lb-tab${tab === 'individual' ? ' lb-tab-active' : ''}`}
            onClick={() => setTab('individual')}
          >
            INDIVIDUAL
          </button>
          <button
            className={`lb-tab${tab === 'team' ? ' lb-tab-active' : ''}`}
            onClick={() => setTab('team')}
          >
            TEAM
          </button>
        </div>

        {/* ── INDIVIDUAL ── */}
        {tab === 'individual' && (
          <>
            {loading && (
              <div style={{
                fontFamily: "'JetBrains Mono',monospace", fontSize: 12,
                color: 'rgba(255,255,255,0.35)', letterSpacing: 2, padding: '12px 0',
              }}>
                // FETCHING LIVE RANKINGS...
              </div>
            )}
            <div className="lb-list">
              {players.slice(0, 10).map(p => {
                const ri = Math.min(p.rank - 1, 3)
                return (
                  <div key={p.id} className={`lb-row ${ROW_CLASS[ri] ?? ''} ${p.isMe ? 'me' : ''}`}>
                    <div className={`rank-badge ${RANK_CLASS[ri]}`}>{p.rank}</div>
                    <div className="lb-avatar">{p.avatar}</div>
                    <div className="lb-name">
                      {p.name}
                      {p.isMe && <span className="you-badge">YOU</span>}
                    </div>
                    <div className="lb-meta">{p.completedCount} missions</div>
                    <div className="lb-pts">{p.score} <span>PTS</span></div>
                  </div>
                )
              })}
            </div>
          </>
        )}

        {/* ── TEAM ── */}
        {tab === 'team' && (
          <div className="lb-list">
            {teams.map((t, i) => {
              const ri = Math.min(i, 3)
              return (
                <div key={t.id} className={`lb-row ${ROW_CLASS[ri] ?? ''}`}>
                  <div className={`rank-badge ${RANK_CLASS[ri]}`}>{i + 1}</div>
                  <div className="lb-team-icon">⚔</div>
                  <div style={{ flex: 1 }}>
                    <div className="lb-name">{t.name}</div>
                    <div className="lb-team-sub">{t.memberCount} MEMBERS · {t.completedCount}/6 MISSIONS</div>
                  </div>
                  <div className="lb-pts">{t.score} <span>PTS</span></div>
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
    </div>
  )
}
