import { useState, useEffect } from 'react'
import { Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom'
import { api } from './api'
import { getSocket, onRandomEvent, onTradeUpdate } from './socket'
import Sidebar from './components/Sidebar'
import Dashboard from './pages/Dashboard'
import AgencyPage from './pages/AgencyPage'
import TraineePage from './pages/TraineePage'
import ConcertPage from './pages/ConcertPage'
import MarketPage from './pages/MarketPage'
import ReportPage from './pages/ReportPage'
import LeaderboardPage from './pages/LeaderboardPage'
import LoginScreen from './pages/LoginScreen'
import { RandomEvent } from './types'

export interface GameState {
  playerId: string | null
  playerName: string
  companyId: string | null
  role: string | null
  company: any | null
  notifications: RandomEvent[]
}

export default function App() {
  const [gameState, setGameState] = useState<GameState>(() => {
    const saved = localStorage.getItem('idol_game_state')
    if (saved) {
      try { return JSON.parse(saved) } catch { /* ignore */ }
    }
    return { playerId: null, playerName: '', companyId: null, role: null, company: null, notifications: [] }
  })
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    localStorage.setItem('idol_game_state', JSON.stringify(gameState))
  }, [gameState])

  useEffect(() => {
    if (gameState.playerId) {
      const socket = getSocket()
      onRandomEvent((event: RandomEvent) => {
        setGameState(prev => ({
          ...prev,
          notifications: [...prev.notifications.slice(-9), event],
        }))
        setTimeout(() => {
          setGameState(prev => ({
            ...prev,
            notifications: prev.notifications.filter(n => n.id !== event.id),
          }))
        }, 8000)
      })
      onTradeUpdate(() => {})
    }
  }, [gameState.playerId])

  useEffect(() => {
    if (gameState.companyId) {
      refreshCompany()
    }
  }, [gameState.companyId])

  const refreshCompany = async () => {
    if (!gameState.companyId) return
    try {
      const company = await api.getCompany(gameState.companyId)
      setGameState(prev => ({ ...prev, company }))
    } catch (e) { /* ignore */ }
  }

  const handleLogin = async (name: string) => {
    try {
      const player = await api.register(name)
      setGameState(prev => ({ ...prev, playerId: player.id, playerName: name, role: player.role }))
      navigate('/agency')
    } catch (e: any) {
      alert(e.message)
    }
  }

  const handleCreateCompany = async (companyName: string) => {
    if (!gameState.playerId) return
    try {
      const company = await api.createCompany(gameState.playerId, companyName)
      setGameState(prev => ({ ...prev, companyId: company.id, company, role: 'ceo' }))
      navigate('/dashboard')
    } catch (e: any) {
      alert(e.message)
    }
  }

  const updateCompany = (company: any) => {
    setGameState(prev => ({ ...prev, company }))
  }

  const clearNotification = (index: number) => {
    setGameState(prev => ({
      ...prev,
      notifications: prev.notifications.filter((_, i) => i !== index),
    }))
  }

  const clearAllNotifications = () => {
    setGameState(prev => ({ ...prev, notifications: [] }))
  }

  const isLoggedIn = !!gameState.playerId
  const hasCompany = !!gameState.companyId

  if (!isLoggedIn) {
    return <LoginScreen onLogin={handleLogin} />
  }

  if (!hasCompany) {
    return <AgencyPage onCreateCompany={handleCreateCompany} playerName={gameState.playerName} />
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar
        company={gameState.company}
        playerName={gameState.playerName}
        role={gameState.role}
        currentPath={location.pathname}
      />
      <main className="flex-1 overflow-y-auto p-6">
        <Routes>
          <Route path="/dashboard" element={<Dashboard gameState={gameState} updateCompany={updateCompany} />} />
          <Route path="/trainees" element={<TraineePage gameState={gameState} updateCompany={updateCompany} />} />
          <Route path="/concert" element={<ConcertPage gameState={gameState} updateCompany={updateCompany} />} />
          <Route path="/market" element={<MarketPage gameState={gameState} updateCompany={updateCompany} />} />
          <Route path="/reports" element={<ReportPage gameState={gameState} />} />
          <Route path="/leaderboard" element={<LeaderboardPage />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </main>

      {gameState.notifications.length > 0 && (
        <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-sm">
          <div className="flex justify-end">
            <button onClick={clearAllNotifications} className="text-xs text-gray-500 hover:text-white bg-black/50 px-2 py-1 rounded">✕ 清除全部</button>
          </div>
          {gameState.notifications.slice(-3).map((event, i) => (
            <div
              key={event.id}
              className={`glass-panel p-3 animate-slide-up cursor-pointer ${
                event.type === 'viral' ? 'border-l-4 border-yellow-400' :
                event.type === 'scandal' ? 'border-l-4 border-red-500' :
                event.type === 'discovery' ? 'border-l-4 border-green-400' :
                'border-l-4 border-blue-400'
              }`}
              onClick={() => clearNotification(gameState.notifications.length - 3 + i)}
            >
              <div className="text-xs text-gray-400">{event.type === 'viral' ? '🔥' : event.type === 'scandal' ? '⚠️' : event.type === 'discovery' ? '⭐' : '🎯'} 事件</div>
              <div className="font-bold text-sm">{event.title}</div>
              <div className="text-xs text-gray-300">{event.description}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
