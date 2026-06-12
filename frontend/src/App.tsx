import { useState } from 'react'
import { CHALLENGES, REWARDS, type Challenge } from './data/mock'
import { api, mapApiClues }                    from './services/indianaApi'
import Navbar           from './components/Navbar'
import LandingPage      from './components/LandingPage'
import PlayerDashboard  from './components/PlayerDashboard'
import RoadmapView      from './components/RoadmapView'
import ChallengeModal   from './components/ChallengeModal'
import LeaderboardPage  from './components/LeaderboardPage'
import RewardsPage      from './components/RewardsPage'
import AdminDashboard   from './components/admin/AdminDashboard'
import AdminHunts       from './components/admin/AdminHunts'
import AdminChallenges  from './components/admin/AdminChallenges'
import AdminReports     from './components/admin/AdminReports'

export type View =
  | 'landing'
  | 'player-dash'
  | 'roadmap'
  | 'leaderboard'
  | 'rewards'
  | 'admin'
  | 'admin-hunts'
  | 'admin-challenges'
  | 'admin-reports'

const ADMIN_VIEWS: View[] = ['admin', 'admin-hunts', 'admin-challenges', 'admin-reports']

export default function App() {
  const [view,            setView]            = useState<View>('landing')
  const [challenges,      setChallenges]      = useState<Challenge[]>(CHALLENGES)
  const [activeChallenge, setActiveChallenge] = useState<Challenge | null>(null)
  const [earnedPoints,    setEarnedPoints]    = useState(0)

  // Player session — set when player registers and joins a hunt
  const [sessionId,   setSessionId]   = useState<string | null>(null)
  const [huntId,      setHuntId]      = useState<string | null>(null)
  const [playerName,  setPlayerName]  = useState('EXPLORER')
  const [joinLoading, setJoinLoading] = useState(false)
  const [joinError,   setJoinError]   = useState('')

  const completedCount = challenges.filter(c => c.status === 'completed').length
  const isAdmin        = ADMIN_VIEWS.includes(view)
  const showNav        = view !== 'landing'

  // Called by LandingPage when the player fills in their name + email
  const handleRegisterAndJoin = async (name: string, email: string): Promise<void> => {
    setJoinLoading(true)
    setJoinError('')
    try {
      // 1. Register player
      const player = await api.registerPlayer(name, email)
      setPlayerName(name.toUpperCase().replace(/\s+/g, '_'))

      // 2. Find first published hunt
      const hunts     = await api.getHunts()
      const pubHunt   = hunts.find(h => h.status === 'published' || h.status === 'active')

      if (pubHunt) {
        setHuntId(pubHunt.id)

        // 3. Join the hunt (creates a session)
        const session = await api.joinHunt(pubHunt.id, player.id, name)
        setSessionId(session.id)
        setEarnedPoints(session.totalPoints)

        // 4. Load challenges for this hunt
        const clues   = await api.getChallenges(pubHunt.id)
        const mapped  = mapApiClues(clues, session.completedClueIds)
        setChallenges(mapped.length > 0 ? mapped : CHALLENGES)
      } else {
        // No published hunt yet — use mock challenges so the UI still works
        setChallenges(CHALLENGES)
        setEarnedPoints(0)
      }

      setView('player-dash')
    } catch (err) {
      const msg = (err as Error).message ?? ''
      if (msg.toLowerCase().includes('already registered')) {
        setJoinError('EMAIL ALREADY REGISTERED — USE A DIFFERENT EMAIL')
      } else {
        // API unavailable: fall back to mock data
        console.warn('API unavailable, running in demo mode:', err)
        setChallenges(CHALLENGES)
        setEarnedPoints(250)
        setView('player-dash')
      }
    } finally {
      setJoinLoading(false)
    }
  }

  // Called by ChallengeModal when a challenge is successfully completed
  const handleComplete = (id: number, pointsFromApi?: number) => {
    const ch = challenges.find(c => c.id === id)
    if (!ch) return
    setChallenges(prev =>
      prev.map(c => {
        if (c.id === id)     return { ...c, status: 'completed' as const }
        if (c.id === id + 1) return { ...c, status: 'available' as const }
        return c
      })
    )
    setEarnedPoints(p => p + (pointsFromApi ?? ch.points))
    setActiveChallenge(null)
  }

  return (
    <>
      {showNav && (
        <Navbar
          view={view}
          onNavigate={setView}
          points={earnedPoints}
          isAdmin={isAdmin}
        />
      )}

      {view === 'landing' && (
        <LandingPage
          onEnter={handleRegisterAndJoin}
          onAdmin={() => setView('admin')}
          loading={joinLoading}
          error={joinError}
          onClearError={() => setJoinError('')}
        />
      )}

      {view === 'player-dash' && (
        <PlayerDashboard
          earnedPoints={earnedPoints}
          completedCount={completedCount}
          challenges={challenges}
          playerName={playerName}
          onNavigate={setView}
        />
      )}

      {view === 'roadmap' && (
        <RoadmapView
          challenges={challenges}
          completedCount={completedCount}
          earnedPoints={earnedPoints}
          onOpenChallenge={setActiveChallenge}
        />
      )}

      {view === 'leaderboard' && (
        <LeaderboardPage
          earnedPoints={earnedPoints}
          huntId={huntId}
          playerName={playerName}
        />
      )}

      {view === 'rewards' && (
        <RewardsPage
          earnedPoints={earnedPoints}
          rewards={REWARDS}
          huntId={huntId}
          sessionId={sessionId}
          totalPoints={challenges.reduce((s, c) => s + c.points, 0)}
        />
      )}

      {view === 'admin'            && <AdminDashboard onNavigate={setView} />}
      {view === 'admin-hunts'      && <AdminHunts />}
      {view === 'admin-challenges' && <AdminChallenges />}
      {view === 'admin-reports'    && <AdminReports />}

      {activeChallenge && (
        <ChallengeModal
          challenge={activeChallenge}
          onClose={() => setActiveChallenge(null)}
          onComplete={handleComplete}
          sessionId={sessionId}
        />
      )}

      {/* Prevent clicking through when a session join is in progress */}
      {joinLoading && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 9999, fontFamily: "'JetBrains Mono',monospace",
          color: 'var(--red)', letterSpacing: 3, fontSize: 14,
        }}>
          CONNECTING TO SERVER...
        </div>
      )}
    </>
  )
}
