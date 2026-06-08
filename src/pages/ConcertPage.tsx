import { useState, useEffect, useRef, useCallback } from 'react'
import { api } from '../api'
import { GameState } from '../App'
import { Concert, Trainee, Danmaku, PerformerStats } from '../types'
import {
  joinConcert, leaveConcert, sendDanmaku,
  onConcertTick, onConcertTickGlobal, onDanmaku, sendSupport,
  onConcertEvent, onSupportUpdate
} from '../socket'

interface Props {
  gameState: GameState
  updateCompany: (company: any) => void
}

interface PerformerRanking {
  id: string
  name: string
  companyId: string
  companyName: string
  overallRating: number
  supportContributed: number
  fansGrowth: number
  revenueContributed: number
}

type RankingSortMode = 'support' | 'fans' | 'revenue'

export default function ConcertPage({ gameState, updateCompany }: Props) {
  const [myTrainees, setMyTrainees] = useState<Trainee[]>([])
  const [activeConcerts, setActiveConcerts] = useState<Concert[]>([])
  const [selectedConcert, setSelectedConcert] = useState<Concert | null>(null)
  const [selectedPerformers, setSelectedPerformers] = useState<string[]>([])
  const [danmakuInput, setDanmakuInput] = useState('')
  const [liveDanmaku, setLiveDanmaku] = useState<Danmaku[]>([])
  const [tab, setTab] = useState<'create' | 'live' | 'joint' | 'daily'>('create')
  const [partnerCompanyId, setPartnerCompanyId] = useState('')
  const [dailyConcert, setDailyConcert] = useState<Concert | null>(null)
  const [performerRankings, setPerformerRankings] = useState<PerformerRanking[]>([])
  const [rankingSortMode, setRankingSortMode] = useState<RankingSortMode>('support')
  const [rankingTraineeNames, setRankingTraineeNames] = useState<Record<string, string>>({})
  const danmakuRef = useRef<HTMLDivElement>(null)
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const selectedConcertIdRef = useRef<string | null>(null)

  const loadData = useCallback(async () => {
    try {
      if (gameState.companyId) {
        const trainees = await api.getCompanyTrainees(gameState.companyId)
        setMyTrainees(trainees)
      }
      const active = await api.getActiveConcerts()
      setActiveConcerts(active)
    } catch (e) { /* ignore */ }
  }, [gameState.companyId])

  const loadDailyConcert = useCallback(async () => {
    try {
      const concert = await api.getDailyConcert()
      setDailyConcert(concert)
    } catch (e) { /* ignore */ }
  }, [])

  const buildPerformerRankings = useCallback(async (concert: Concert) => {
    if (!concert || concert.performerIds.length === 0) {
      setPerformerRankings([])
      return
    }
    try {
      const traineeMap: Record<string, Trainee> = {}
      if (gameState.companyId) {
        try {
          const companyTrainees = await api.getCompanyTrainees(gameState.companyId)
          for (const t of companyTrainees) traineeMap[t.id] = t
        } catch (_e) { /* ignore */ }
      }
      const rankings: PerformerRanking[] = concert.performerIds.map(pid => {
        const trainee = traineeMap[pid]
        const stats = concert.performerStats?.[pid]
        return {
          id: pid,
          name: trainee?.name || `练习生#${pid.slice(-4)}`,
          companyId: trainee?.companyId || concert.hostCompanyId,
          companyName: '',
          overallRating: trainee?.overallRating || 0,
          supportContributed: stats?.supportContributed || 0,
          fansGrowth: stats?.fansGrowth || 0,
          revenueContributed: stats?.revenueContributed || 0,
        }
      })
      setPerformerRankings(rankings)
    } catch (e) { /* ignore */ }
  }, [gameState.companyId])

  const fetchSelectedConcert = useCallback(async () => {
    const id = selectedConcertIdRef.current
    if (!id) return
    try {
      const concert = await api.getConcert(id)
      if (selectedConcertIdRef.current === id) {
        setSelectedConcert(concert)
      }
    } catch (e) { /* ignore */ }
  }, [])

  useEffect(() => {
    loadData()
    loadDailyConcert()

    onConcertTick((data: any) => {
      const id = data.concertId
      if (!id) return
      const statsUpdate = data.performerStats ? { performerStats: data.performerStats } : {}
      setSelectedConcert(prev => {
        if (prev && prev.id === id) {
          return { ...prev, fansCount: data.fansCount ?? prev.fansCount, supportValue: data.supportValue ?? prev.supportValue, revenue: data.revenue ?? prev.revenue, ...statsUpdate }
        }
        return prev
      })
      setActiveConcerts(prev => prev.map(c => c.id === id ? { ...c, fansCount: data.fansCount ?? c.fansCount, supportValue: data.supportValue ?? c.supportValue, revenue: data.revenue ?? c.revenue, ...statsUpdate } : c))
    })

    onConcertTickGlobal((data: any) => {
      const id = data.concertId
      if (!id) return
      const statsUpdate = data.performerStats ? { performerStats: data.performerStats } : {}
      setActiveConcerts(prev => prev.map(c => c.id === id ? { ...c, fansCount: data.fansCount ?? c.fansCount, supportValue: data.supportValue ?? c.supportValue, revenue: data.revenue ?? c.revenue, ...statsUpdate } : c))
      setDailyConcert(prev => prev && prev.id === id ? { ...prev, fansCount: data.fansCount ?? prev.fansCount, supportValue: data.supportValue ?? prev.supportValue, revenue: data.revenue ?? prev.revenue, ...statsUpdate } : prev)
      setSelectedConcert(prev => {
        if (prev && prev.id === id) {
          return { ...prev, fansCount: data.fansCount ?? prev.fansCount, supportValue: data.supportValue ?? prev.supportValue, revenue: data.revenue ?? prev.revenue, ...statsUpdate }
        }
        return prev
      })
    })

    onSupportUpdate((data: any) => {
      const statsUpdate = data.performerStats ? { performerStats: data.performerStats } : {}
      setSelectedConcert(prev => {
        if (!prev) return prev
        return { ...prev, supportValue: data.supportValue ?? prev.supportValue, revenue: data.revenue ?? prev.revenue, ...statsUpdate }
      })
    })

    onDanmaku((data: Danmaku) => {
      setLiveDanmaku(prev => [...prev.slice(-50), data])
    })

    onConcertEvent((_data: any) => {
      loadData()
      loadDailyConcert()
    })

    return () => { leaveConcert('') }
  }, [])

  useEffect(() => {
    selectedConcertIdRef.current = selectedConcert?.id ?? null
  }, [selectedConcert?.id])

  useEffect(() => {
    if (danmakuRef.current) {
      danmakuRef.current.scrollTop = danmakuRef.current.scrollHeight
    }
  }, [liveDanmaku])

  useEffect(() => {
    if (selectedConcert && selectedConcert.status === 'live') {
      if (pollRef.current) clearInterval(pollRef.current)
      pollRef.current = setInterval(fetchSelectedConcert, 5000)
      return () => {
        if (pollRef.current) clearInterval(pollRef.current)
        pollRef.current = null
      }
    } else {
      if (pollRef.current) clearInterval(pollRef.current)
      pollRef.current = null
    }
  }, [selectedConcert?.id, selectedConcert?.status === 'live', fetchSelectedConcert])

  useEffect(() => {
    if (selectedConcert && selectedConcert.status === 'live') {
      joinConcert(selectedConcert.id)
      fetchSelectedConcert()
    }
  }, [selectedConcert?.id, selectedConcert?.status === 'live'])

  useEffect(() => {
    if (selectedConcert && selectedConcert.status === 'live') {
      const buildRankings = async () => {
        const nameMap: Record<string, string> = { ...rankingTraineeNames }
        for (const t of myTrainees) {
          nameMap[t.id] = t.name
        }
        for (const pid of selectedConcert.performerIds) {
          if (!nameMap[pid]) {
            try {
              const info = await api.getTraineePublic(pid)
              nameMap[pid] = info.name
            } catch (_e) {
              nameMap[pid] = `练习生#${pid.slice(-4)}`
            }
          }
        }
        setRankingTraineeNames(nameMap)
        const rankings: PerformerRanking[] = selectedConcert.performerIds.map(pid => {
          const stats = selectedConcert.performerStats?.[pid]
          return {
            id: pid,
            name: nameMap[pid] || `练习生#${pid.slice(-4)}`,
            companyId: myTrainees.find(t => t.id === pid)?.companyId || selectedConcert.hostCompanyId,
            companyName: '',
            overallRating: myTrainees.find(t => t.id === pid)?.overallRating || 0,
            supportContributed: stats?.supportContributed || 0,
            fansGrowth: stats?.fansGrowth || 0,
            revenueContributed: stats?.revenueContributed || 0,
          }
        })
        setPerformerRankings(rankings)
      }
      buildRankings()
    }
  }, [selectedConcert?.id, selectedConcert?.performerStats, selectedConcert?.status === 'live'])

  const handleCreateConcert = async () => {
    if (!gameState.companyId || selectedPerformers.length === 0) return
    try {
      const concert = await api.createConcert(gameState.companyId, selectedPerformers)
      setSelectedConcert(concert)
      joinConcert(concert.id)
      setTab('live')
      loadData()
    } catch (e: any) {
      alert(e.message)
    }
  }

  const handleStartConcert = async (concertId: string) => {
    try {
      const concert = await api.startConcert(concertId)
      setSelectedConcert(concert)
      joinConcert(concertId)
      loadData()
    } catch (e: any) {
      alert(e.message)
    }
  }

  const handleEndConcert = async (concertId: string) => {
    try {
      const concert = await api.endConcert(concertId)
      leaveConcert(concertId)
      setSelectedConcert(null)
      setLiveDanmaku([])
      setPerformerRankings([])
      updateCompany(await api.getCompany(gameState.companyId!))
      loadData()
    } catch (e: any) {
      alert(e.message)
    }
  }

  const handleCreateJointConcert = async () => {
    if (!gameState.companyId || !partnerCompanyId || selectedPerformers.length === 0) return
    try {
      const concert = await api.createJointConcert(gameState.companyId, partnerCompanyId, selectedPerformers)
      setSelectedConcert(concert)
      joinConcert(concert.id)
      setTab('live')
      loadData()
    } catch (e: any) {
      alert(e.message)
    }
  }

  const handleSendDanmaku = () => {
    if (!danmakuInput.trim() || !selectedConcert) return
    sendDanmaku(selectedConcert.id, gameState.playerId!, gameState.playerName, danmakuInput)
    setDanmakuInput('')
  }

  const handleSupport = (amount: number) => {
    if (!selectedConcert) return
    sendSupport(selectedConcert.id, amount)
  }

  const handleJoinConcert = (concert: Concert) => {
    setSelectedConcert(concert)
    joinConcert(concert.id)
    setTab('live')
  }

  const togglePerformer = (id: string) => {
    setSelectedPerformers(prev =>
      prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]
    )
  }

  const isJointConcert = (c: Concert) => c.jointCompanyIds && c.jointCompanyIds.length > 0

  const renderLiveRanking = () => {
    if (performerRankings.length === 0) return null

    const sortFns: Record<RankingSortMode, (a: PerformerRanking, b: PerformerRanking) => number> = {
      support: (a, b) => b.supportContributed - a.supportContributed,
      fans: (a, b) => b.fansGrowth - a.fansGrowth,
      revenue: (a, b) => b.revenueContributed - a.revenueContributed,
    }
    const sortLabels: Record<RankingSortMode, string> = {
      support: '应援值',
      fans: '粉丝增长',
      revenue: '演唱会收入',
    }

    const sorted = [...performerRankings].sort(sortFns[rankingSortMode])

    return (
      <div className="glass-panel p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-white">🏆 实时演出排名</h3>
          <div className="flex gap-1">
            {(['support', 'fans', 'revenue'] as RankingSortMode[]).map(mode => (
              <button
                key={mode}
                onClick={() => setRankingSortMode(mode)}
                className={`text-xs px-3 py-1 rounded-full transition-all ${
                  rankingSortMode === mode
                    ? 'bg-idol-pink/20 text-idol-pink border border-idol-pink/30'
                    : 'text-gray-400 bg-white/5 hover:text-white'
                }`}
              >
                {sortLabels[mode]}
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-2">
          {sorted.map((p, idx) => (
            <div key={p.id} className="flex items-center gap-3 bg-white/5 rounded-lg p-3">
              <span className={`text-lg font-bold w-8 text-center ${idx === 0 ? 'text-yellow-400' : idx === 1 ? 'text-gray-300' : idx === 2 ? 'text-amber-600' : 'text-gray-500'}`}>
                {idx + 1}
              </span>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-white">{p.name}</span>
                  <span className="text-xs text-gray-400">{p.companyName || '—'}</span>
                </div>
                <div className="flex gap-4 text-xs text-gray-400 mt-1">
                  <span className={rankingSortMode === 'support' ? 'text-idol-gold font-medium' : ''}>
                    应援 {p.supportContributed.toLocaleString()}
                  </span>
                  <span className={rankingSortMode === 'fans' ? 'text-idol-pink font-medium' : ''}>
                    粉丝 +{p.fansGrowth.toLocaleString()}
                  </span>
                  <span className={rankingSortMode === 'revenue' ? 'text-idol-blue font-medium' : ''}>
                    收入 ¥{p.revenueContributed.toLocaleString()}
                  </span>
                </div>
              </div>
              <div className="text-xs text-gray-500">
                实力 {p.overallRating}
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  const renderConcertCard = (c: Concert) => (
    <div
      key={c.id}
      className="glass-panel p-4 cursor-pointer hover:bg-white/5 transition-all"
      onClick={() => handleJoinConcert(c)}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="font-bold text-white">{c.name}</span>
          {isJointConcert(c) && (
            <span className="text-xs text-blue-400 px-2 py-0.5 rounded bg-blue-500/20">联名</span>
          )}
          {c.status === 'live' && (
            <span className="text-xs text-red-400 pulse-glow px-2 py-0.5 rounded bg-red-500/20">直播中</span>
          )}
          {c.status === 'preparing' && (
            <span className="text-xs text-yellow-400 px-2 py-0.5 rounded bg-yellow-500/20">准备中</span>
          )}
        </div>
        <div className="text-sm text-gray-400">
          观众 {c.fansCount.toLocaleString()} · 应援 {c.supportValue.toLocaleString()}
        </div>
      </div>
    </div>
  )

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-slide-up">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">🎤 演唱会</h1>
        <button onClick={() => { loadData(); loadDailyConcert() }} className="btn-secondary text-sm">🔄 刷新</button>
      </div>

      <div className="flex gap-2 flex-wrap">
        {(['create', 'joint', 'live', 'daily'] as const).map(t => (
          <button
            key={t}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              tab === t ? 'bg-gradient-to-r from-idol-pink/20 to-idol-purple/20 text-white border border-idol-pink/30' : 'text-gray-400 hover:text-white bg-white/5'
            }`}
            onClick={() => setTab(t)}
          >
            {t === 'create' ? '🎤 创建演唱会' : t === 'joint' ? '🤝 联名演唱会' : t === 'daily' ? '🌍 全服演唱会' : '📺 正在直播'}
          </button>
        ))}
      </div>

      {(tab === 'create' || tab === 'joint') && (
        <div className="grid grid-cols-3 gap-6">
          <div className="col-span-2">
            <h2 className="text-lg font-bold text-white mb-3">选择表演者</h2>
            <div className="space-y-2">
              {myTrainees.length === 0 ? (
                <div className="glass-panel p-8 text-center text-gray-500">还没有练习生</div>
              ) : (
                myTrainees.map(t => (
                  <div
                    key={t.id}
                    className={`glass-panel p-3 cursor-pointer transition-all ${
                      selectedPerformers.includes(t.id) ? 'border-idol-pink bg-idol-pink/5' : 'hover:bg-white/5'
                    }`}
                    onClick={() => togglePerformer(t.id)}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                        selectedPerformers.includes(t.id) ? 'border-idol-pink bg-idol-pink' : 'border-gray-600'
                      }`}>
                        {selectedPerformers.includes(t.id) && <span className="text-white text-xs">✓</span>}
                      </div>
                      <span className="font-medium">{t.name}</span>
                      <span className="text-xs text-gray-400 ml-auto">
                        实力 {t.overallRating} · 体力 {t.stamina}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div>
            {tab === 'joint' && (
              <div className="mb-4">
                <h3 className="text-sm font-bold text-white mb-2">合作公司ID</h3>
                <input
                  value={partnerCompanyId}
                  onChange={e => setPartnerCompanyId(e.target.value)}
                  className="input-idol text-sm"
                  placeholder="输入合作公司ID..."
                />
              </div>
            )}

            <div className="glass-panel p-4">
              <h3 className="font-bold text-white mb-3">演唱会信息</h3>
              <div className="space-y-2 text-sm text-gray-300">
                <div>表演者: {selectedPerformers.length}人</div>
                <div>预计时长: 30分钟</div>
                <div>状态: 准备中</div>
              </div>
              <button
                onClick={tab === 'joint' ? handleCreateJointConcert : handleCreateConcert}
                className="btn-idol w-full mt-4"
                disabled={selectedPerformers.length === 0 || (tab === 'joint' && !partnerCompanyId)}
              >
                {tab === 'joint' ? '🤝 创建联名演唱会' : '🎤 创建演唱会'}
              </button>
            </div>
          </div>
        </div>
      )}

      {tab === 'daily' && (
        <div className="space-y-4">
          {dailyConcert ? (
            <div className="glass-panel p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-xl font-bold text-white">{dailyConcert.name}</h2>
                  <div className="flex gap-3 mt-1 text-sm text-gray-400">
                    <span>观众 {dailyConcert.fansCount.toLocaleString()}</span>
                    <span>应援 {dailyConcert.supportValue.toLocaleString()}</span>
                    <span>收入 ¥{dailyConcert.revenue.toLocaleString()}</span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {dailyConcert.status === 'live' && (
                    <span className="text-xs text-red-400 pulse-glow px-3 py-1 rounded-full bg-red-500/20">🔴 直播中</span>
                  )}
                  {dailyConcert.status === 'preparing' && (
                    <span className="text-xs text-yellow-400 px-3 py-1 rounded-full bg-yellow-500/20">准备中</span>
                  )}
                  {dailyConcert.status === 'ended' && (
                    <span className="text-xs text-gray-400 px-3 py-1 rounded-full bg-gray-500/20">已结束</span>
                  )}
                  {dailyConcert.status !== 'ended' && (
                    <button
                      className="btn-idol text-sm"
                      onClick={() => handleJoinConcert(dailyConcert)}
                    >
                      加入观看
                    </button>
                  )}
                </div>
              </div>
              {dailyConcert.performerIds.length > 0 && (
                <div className="text-sm text-gray-400">
                  表演者: {dailyConcert.performerIds.length}人
                </div>
              )}
            </div>
          ) : (
            <div className="glass-panel p-8 text-center text-gray-500">
              暂无全服演唱会，请稍后再来查看
            </div>
          )}
        </div>
      )}

      {tab === 'live' && (
        <div className="space-y-4">
          {selectedConcert ? (
            <>
              <div className="grid grid-cols-4 gap-4">
                <div className="glass-panel p-4 text-center">
                  <div className="text-gray-400 text-xs">在线观众</div>
                  <div className="text-2xl font-bold text-idol-pink">
                    {selectedConcert.fansCount.toLocaleString()}
                  </div>
                </div>
                <div className="glass-panel p-4 text-center">
                  <div className="text-gray-400 text-xs">应援值</div>
                  <div className="text-2xl font-bold text-idol-gold">
                    {selectedConcert.supportValue.toLocaleString()}
                  </div>
                </div>
                <div className="glass-panel p-4 text-center">
                  <div className="text-gray-400 text-xs">收入</div>
                  <div className="text-2xl font-bold text-idol-blue">
                    ¥{selectedConcert.revenue.toLocaleString()}
                  </div>
                </div>
                <div className="glass-panel p-4 text-center">
                  <div className="text-gray-400 text-xs">状态</div>
                  <div className={`text-lg font-bold ${selectedConcert.status === 'live' ? 'text-red-400 pulse-glow' : 'text-green-400'}`}>
                    {selectedConcert.status === 'live' ? '🔴 直播中' : selectedConcert.status === 'ended' ? '已结束' : '准备中'}
                  </div>
                </div>
              </div>

              {renderLiveRanking()}

              <div className="glass-panel p-4">
                <h3 className="font-bold text-white mb-3">💬 弹幕互动</h3>
                <div ref={danmakuRef} className="h-48 overflow-y-auto space-y-1 mb-3 bg-black/20 rounded-lg p-3">
                  {liveDanmaku.length === 0 ? (
                    <div className="text-gray-500 text-sm text-center">等待弹幕...</div>
                  ) : (
                    liveDanmaku.map(dm => (
                      <div key={dm.id} className="text-sm">
                        <span style={{ color: dm.color }} className="font-medium">{dm.userName}</span>
                        <span className="text-gray-300 ml-2">{dm.content}</span>
                      </div>
                    ))
                  )}
                </div>
                <div className="flex gap-2">
                  <input
                    value={danmakuInput}
                    onChange={e => setDanmakuInput(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleSendDanmaku()}
                    className="input-idol flex-1 text-sm"
                    placeholder="发送弹幕..."
                  />
                  <button onClick={handleSendDanmaku} className="btn-idol text-sm">发送</button>
                </div>
              </div>

              <div className="flex gap-2">
                <button onClick={() => handleSupport(10)} className="btn-idol text-sm">🌸 应援x10</button>
                <button onClick={() => handleSupport(100)} className="btn-idol text-sm">💫 应援x100</button>
                <button onClick={() => handleSupport(1000)} className="btn-idol text-sm">⭐ 应援x1000</button>
                {selectedConcert.status === 'preparing' && (
                  <button onClick={() => handleStartConcert(selectedConcert.id)} className="btn-idol text-sm ml-auto">▶️ 开始演出</button>
                )}
                {selectedConcert.status === 'live' && (
                  <button onClick={() => handleEndConcert(selectedConcert.id)} className="text-sm py-1 px-4 rounded bg-red-500/20 text-red-400 hover:bg-red-500/30 ml-auto">
                    ⏹️ 结束演出
                  </button>
                )}
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <div className="glass-panel p-8 text-center text-gray-500">
                选择一个演唱会加入，或创建新演唱会
              </div>
              {activeConcerts.length > 0 && (
                <div>
                  <h3 className="font-bold text-white mb-3">📺 正在进行的演唱会</h3>
                  <div className="space-y-2">
                    {activeConcerts.map(c => renderConcertCard(c))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
