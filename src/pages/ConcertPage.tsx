import { useState, useEffect, useRef } from 'react'
import { api } from '../api'
import { GameState } from '../App'
import { Concert, Trainee, Danmaku } from '../types'
import { joinConcert, leaveConcert, sendDanmaku, onConcertTick, onDanmaku, sendSupport, onConcertEvent } from '../socket'

interface Props {
  gameState: GameState
  updateCompany: (company: any) => void
}

export default function ConcertPage({ gameState, updateCompany }: Props) {
  const [myTrainees, setMyTrainees] = useState<Trainee[]>([])
  const [activeConcerts, setActiveConcerts] = useState<Concert[]>([])
  const [selectedConcert, setSelectedConcert] = useState<Concert | null>(null)
  const [selectedPerformers, setSelectedPerformers] = useState<string[]>([])
  const [danmakuInput, setDanmakuInput] = useState('')
  const [liveDanmaku, setLiveDanmaku] = useState<Danmaku[]>([])
  const [concertStatus, setConcertStatus] = useState<Record<string, any>>({})
  const [tab, setTab] = useState<'create' | 'live' | 'joint'>('create')
  const [partnerCompanyId, setPartnerCompanyId] = useState('')
  const danmakuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    loadData()

    onConcertTick((data: any) => {
      setConcertStatus(prev => ({ ...prev, [data.concertId || 'current']: data }))
    })

    onDanmaku((data: Danmaku) => {
      setLiveDanmaku(prev => [...prev.slice(-50), data])
    })

    onConcertEvent((data: any) => {
      loadData()
    })

    return () => { leaveConcert('') }
  }, [])

  useEffect(() => {
    if (danmakuRef.current) {
      danmakuRef.current.scrollTop = danmakuRef.current.scrollHeight
    }
  }, [liveDanmaku])

  const loadData = async () => {
    try {
      if (gameState.companyId) {
        const trainees = await api.getCompanyTrainees(gameState.companyId)
        setMyTrainees(trainees)
      }
      const active = await api.getActiveConcerts()
      setActiveConcerts(active)
    } catch (e) { /* ignore */ }
  }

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

  const togglePerformer = (id: string) => {
    setSelectedPerformers(prev =>
      prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]
    )
  }

  const status = selectedConcert ? concertStatus[selectedConcert.id] : null

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-slide-up">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">🎤 演唱会</h1>
        <button onClick={loadData} className="btn-secondary text-sm">🔄 刷新</button>
      </div>

      <div className="flex gap-2">
        {['create', 'joint', 'live'].map(t => (
          <button
            key={t}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              tab === t ? 'bg-gradient-to-r from-idol-pink/20 to-idol-purple/20 text-white border border-idol-pink/30' : 'text-gray-400 hover:text-white bg-white/5'
            }`}
            onClick={() => setTab(t as any)}
          >
            {t === 'create' ? '🎤 创建演唱会' : t === 'joint' ? '🤝 联名演唱会' : '📺 正在直播'}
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

      {tab === 'live' && (
        <div className="space-y-4">
          {selectedConcert ? (
            <>
              <div className="grid grid-cols-4 gap-4">
                <div className="glass-panel p-4 text-center">
                  <div className="text-gray-400 text-xs">在线观众</div>
                  <div className="text-2xl font-bold text-idol-pink">
                    {(status?.fansCount || selectedConcert.fansCount || 0).toLocaleString()}
                  </div>
                </div>
                <div className="glass-panel p-4 text-center">
                  <div className="text-gray-400 text-xs">应援值</div>
                  <div className="text-2xl font-bold text-idol-gold">
                    {(status?.supportValue || selectedConcert.supportValue || 0).toLocaleString()}
                  </div>
                </div>
                <div className="glass-panel p-4 text-center">
                  <div className="text-gray-400 text-xs">收入</div>
                  <div className="text-2xl font-bold text-idol-blue">
                    ¥{(status?.revenue || selectedConcert.revenue || 0).toLocaleString()}
                  </div>
                </div>
                <div className="glass-panel p-4 text-center">
                  <div className="text-gray-400 text-xs">状态</div>
                  <div className={`text-lg font-bold ${selectedConcert.status === 'live' ? 'text-red-400 pulse-glow' : 'text-green-400'}`}>
                    {selectedConcert.status === 'live' ? '🔴 直播中' : selectedConcert.status === 'ended' ? '已结束' : '准备中'}
                  </div>
                </div>
              </div>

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
                    {activeConcerts.map(c => (
                      <div
                        key={c.id}
                        className="glass-panel p-4 cursor-pointer hover:bg-white/5 transition-all"
                        onClick={() => {
                          setSelectedConcert(c)
                          joinConcert(c.id)
                        }}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="font-bold text-white">{c.name}</span>
                            <span className="text-xs text-red-400 ml-2 pulse-glow px-2 py-0.5 rounded bg-red-500/20">直播中</span>
                          </div>
                          <div className="text-sm text-gray-400">
                            观众 {c.fansCount.toLocaleString()} · 应援 {c.supportValue.toLocaleString()}
                          </div>
                        </div>
                      </div>
                    ))}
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
