import { useState, useEffect, useRef, useCallback } from 'react'
import { api } from '../api'
import { LeaderboardEntry, PATH_LABELS, ROLE_LABELS, TrainingPath } from '../types'

type LeaderboardType = 'assets' | 'popularity' | 'concert'

interface CompanyPublic {
  id: string
  name: string
  level: number
  reputation: number
  totalAssets: number
  concertRevenue: number
  members: { name: string; role: string }[]
  trainees: {
    id: string
    name: string
    overallRating: number
    popularity: number
    fans: number
    age: number
    gender: string
    recommendedPath: TrainingPath
    status: string
    salary: number
  }[]
  recentConcerts: { id: string; name: string; revenue: number; rating: number }[]
}

interface TraineePublic {
  id: string
  name: string
  age: number
  gender: string
  overallRating: number
  popularity: number
  fans: number
  recommendedPath: TrainingPath
  companyId: string | null
  companyName: string | null
  recentConcerts: { name: string; revenue: number; rating: number }[]
}

type DetailMode = 'company' | 'trainee'

const leaderboardConfig: Record<LeaderboardType, { title: string; icon: string; unit: string; label: string }> = {
  assets: { title: '公司总资产', icon: '💰', unit: '¥', label: '总资产' },
  popularity: { title: '偶像人气', icon: '🌟', unit: '', label: '人气值' },
  concert: { title: '演唱会收益', icon: '🎤', unit: '¥', label: '收益' },
}

export default function LeaderboardPage() {
  const [type, setType] = useState<LeaderboardType>('assets')
  const [data, setData] = useState<LeaderboardEntry[]>([])
  const [loading, setLoading] = useState(false)

  const [detailMode, setDetailMode] = useState<DetailMode | null>(null)
  const [companyDetail, setCompanyDetail] = useState<CompanyPublic | null>(null)
  const [traineeDetail, setTraineeDetail] = useState<TraineePublic | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [savedScrollTop, setSavedScrollTop] = useState(0)

  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    loadLeaderboard()
  }, [type])

  const loadLeaderboard = async () => {
    setLoading(true)
    try {
      const result = await api.getLeaderboard(type)
      setData(result)
    } catch { /* ignore */ }
    setLoading(false)
  }

  const openCompanyDetail = useCallback(async (companyId: string) => {
    if (listRef.current) {
      setSavedScrollTop(listRef.current.scrollTop)
    }
    setDetailMode('company')
    setCompanyDetail(null)
    setDetailLoading(true)
    try {
      const result = await api.getCompanyPublic(companyId)
      setCompanyDetail(result)
    } catch { /* ignore */ }
    setDetailLoading(false)
  }, [])

  const openTraineeDetail = useCallback(async (traineeId: string) => {
    if (listRef.current) {
      setSavedScrollTop(listRef.current.scrollTop)
    }
    setDetailMode('trainee')
    setTraineeDetail(null)
    setDetailLoading(true)
    try {
      const result = await api.getTraineePublic(traineeId)
      setTraineeDetail(result)
    } catch { /* ignore */ }
    setDetailLoading(false)
  }, [])

  const closeDetail = useCallback(() => {
    setDetailMode(null)
    setCompanyDetail(null)
    setTraineeDetail(null)
    setTimeout(() => {
      if (listRef.current) {
        listRef.current.scrollTop = savedScrollTop
      }
    }, 0)
  }, [savedScrollTop])

  const handleEntryClick = useCallback((entry: LeaderboardEntry) => {
    if (type === 'popularity') {
      openTraineeDetail(entry.id)
    } else {
      openCompanyDetail(entry.id)
    }
  }, [type, openCompanyDetail, openTraineeDetail])

  const handleTraineeInCompanyClick = useCallback((traineeId: string) => {
    openTraineeDetail(traineeId)
  }, [openTraineeDetail])

  const handleTraineeBackToCompany = useCallback(() => {
    if (traineeDetail?.companyId) {
      openCompanyDetail(traineeDetail.companyId)
    }
  }, [traineeDetail, openCompanyDetail])

  const config = leaderboardConfig[type]

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-slide-up">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">🏆 全服排行榜</h1>
        <button onClick={loadLeaderboard} className="btn-secondary text-sm">🔄 刷新</button>
      </div>

      <div className="flex gap-2">
        {(Object.keys(leaderboardConfig) as LeaderboardType[]).map(t => (
          <button
            key={t}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              type === t
                ? 'bg-gradient-to-r from-idol-pink/20 to-idol-purple/20 text-white border border-idol-pink/30'
                : 'text-gray-400 hover:text-white bg-white/5'
            }`}
            onClick={() => { setType(t); closeDetail() }}
          >
            {leaderboardConfig[t].icon} {leaderboardConfig[t].title}
          </button>
        ))}
      </div>

      <div ref={listRef} className="relative" style={{ maxHeight: 'calc(100vh - 220px)', overflowY: 'auto' }}>
        {detailMode ? (
          <div className="space-y-4">
            <button
              onClick={detailMode === 'trainee' && traineeDetail?.companyId ? handleTraineeBackToCompany : closeDetail}
              className="btn-secondary text-sm"
            >
              ← 返回排行榜
            </button>

            {detailLoading ? (
              <div className="text-center py-12 text-gray-500">加载中...</div>
            ) : detailMode === 'company' && companyDetail ? (
              <CompanyDetailPanel
                company={companyDetail}
                onTraineeClick={handleTraineeInCompanyClick}
              />
            ) : detailMode === 'trainee' && traineeDetail ? (
              <TraineeDetailPanel trainee={traineeDetail} />
            ) : (
              <div className="glass-panel p-12 text-center text-gray-500">未找到数据</div>
            )}
          </div>
        ) : (
          <>
            {loading ? (
              <div className="text-center py-12 text-gray-500">加载中...</div>
            ) : data.length === 0 ? (
              <div className="glass-panel p-12 text-center text-gray-500">暂无排行数据</div>
            ) : (
              <div className="space-y-2">
                {data.slice(0, 3).map((entry, i) => (
                  <div
                    key={entry.id}
                    className={`glass-panel p-5 gradient-border cursor-pointer hover:bg-white/5 transition-colors ${
                      i === 0 ? 'border-yellow-500/50' : i === 1 ? 'border-gray-400/50' : 'border-orange-500/50'
                    }`}
                    onClick={() => handleEntryClick(entry)}
                  >
                    <div className="flex items-center gap-4">
                      <div className={`text-4xl ${i === 0 ? 'animate-float' : ''}`}>
                        {i === 0 ? '🥇' : i === 1 ? '🥈' : '🥉'}
                      </div>
                      <div className="flex-1">
                        <div className="font-bold text-lg text-white">{entry.name}</div>
                        {entry.extra?.traineeCount && (
                          <div className="text-xs text-gray-400">练习生: {entry.extra.traineeCount}人</div>
                        )}
                        {entry.extra?.companyId && (
                          <div className="text-xs text-gray-400">所属公司</div>
                        )}
                      </div>
                      <div className="text-right">
                        <div className="text-2xl font-bold bg-gradient-to-r from-idol-gold to-idol-pink bg-clip-text text-transparent">
                          {config.unit}{entry.value.toLocaleString()}
                        </div>
                        <div className="text-xs text-gray-400">{config.label}</div>
                      </div>
                    </div>
                  </div>
                ))}

                {data.length > 3 && (
                  <div className="glass-panel overflow-hidden">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-white/5">
                          <th className="text-left p-3 text-gray-400 font-medium">排名</th>
                          <th className="text-left p-3 text-gray-400 font-medium">名称</th>
                          <th className="text-right p-3 text-gray-400 font-medium">{config.label}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.slice(3).map(entry => (
                          <tr
                            key={entry.id}
                            className="border-b border-white/5 hover:bg-white/5 transition-colors cursor-pointer"
                            onClick={() => handleEntryClick(entry)}
                          >
                            <td className="p-3 text-gray-400">{entry.rank}</td>
                            <td className="p-3 text-white">{entry.name}</td>
                            <td className="p-3 text-right text-idol-gold">{config.unit}{entry.value.toLocaleString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

function CompanyDetailPanel({ company, onTraineeClick }: { company: CompanyPublic; onTraineeClick: (id: string) => void }) {
  return (
    <div className="space-y-4">
      <div className="glass-panel p-6">
        <div className="flex items-center gap-4 mb-4">
          <div className="text-4xl">🏢</div>
          <div className="flex-1">
            <h2 className="text-xl font-bold text-white">{company.name}</h2>
            <div className="flex gap-3 mt-1 text-sm text-gray-400">
              <span>Lv.{company.level}</span>
              <span>声誉 {company.reputation}</span>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="glass-panel p-3 text-center">
            <div className="text-xs text-gray-400 mb-1">总资产</div>
            <div className="text-lg font-bold bg-gradient-to-r from-idol-gold to-idol-pink bg-clip-text text-transparent">
              ¥{company.totalAssets.toLocaleString()}
            </div>
          </div>
          <div className="glass-panel p-3 text-center">
            <div className="text-xs text-gray-400 mb-1">演唱会收益</div>
            <div className="text-lg font-bold bg-gradient-to-r from-idol-gold to-idol-pink bg-clip-text text-transparent">
              ¥{company.concertRevenue.toLocaleString()}
            </div>
          </div>
        </div>
      </div>

      {company.members.length > 0 && (
        <div className="glass-panel p-4">
          <h3 className="text-sm font-medium text-gray-300 mb-3">👥 成员</h3>
          <div className="flex flex-wrap gap-2">
            {company.members.map((m, i) => (
              <span key={i} className="px-3 py-1 rounded-full text-xs bg-idol-purple/20 text-white border border-idol-purple/30">
                {m.name} <span className="text-gray-400">({ROLE_LABELS[m.role as keyof typeof ROLE_LABELS] || m.role})</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {company.trainees.length > 0 && (
        <div className="glass-panel p-4">
          <h3 className="text-sm font-medium text-gray-300 mb-3">🌟 旗下练习生 ({company.trainees.length})</h3>
          <div className="space-y-2">
            {company.trainees.map(t => (
              <div
                key={t.id}
                className="flex items-center gap-3 p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors cursor-pointer"
                onClick={() => onTraineeClick(t.id)}
              >
                <div className="text-2xl">{t.gender === 'female' ? '👩' : '👨'}</div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-white text-sm">{t.name}</div>
                  <div className="text-xs text-gray-400">{PATH_LABELS[t.recommendedPath]} · {t.status}</div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-sm font-bold text-idol-gold">⭐ {t.overallRating.toFixed(1)}</div>
                  <div className="text-xs text-gray-400">粉丝 {t.fans.toLocaleString()}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {company.recentConcerts.length > 0 && (
        <div className="glass-panel p-4">
          <h3 className="text-sm font-medium text-gray-300 mb-3">🎤 近期演唱会</h3>
          <div className="space-y-2">
            {company.recentConcerts.map(c => (
              <div key={c.id} className="flex items-center justify-between p-3 rounded-lg bg-white/5">
                <div>
                  <div className="text-sm text-white">{c.name}</div>
                  <div className="text-xs text-gray-400">评分 {c.rating.toFixed(1)}</div>
                </div>
                <div className="text-sm font-bold text-idol-gold">¥{c.revenue.toLocaleString()}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function TraineeDetailPanel({ trainee }: { trainee: TraineePublic }) {
  return (
    <div className="space-y-4">
      <div className="glass-panel p-6">
        <div className="flex items-center gap-4 mb-4">
          <div className="text-4xl">{trainee.gender === 'female' ? '👩' : '👨'}</div>
          <div className="flex-1">
            <h2 className="text-xl font-bold text-white">{trainee.name}</h2>
            <div className="flex gap-3 mt-1 text-sm text-gray-400">
              <span>{trainee.age}岁</span>
              <span>{trainee.gender === 'female' ? '女' : '男'}</span>
              <span>{PATH_LABELS[trainee.recommendedPath]}</span>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div className="glass-panel p-3 text-center">
            <div className="text-xs text-gray-400 mb-1">综合评分</div>
            <div className="text-lg font-bold bg-gradient-to-r from-idol-gold to-idol-pink bg-clip-text text-transparent">
              ⭐ {trainee.overallRating.toFixed(1)}
            </div>
          </div>
          <div className="glass-panel p-3 text-center">
            <div className="text-xs text-gray-400 mb-1">人气值</div>
            <div className="text-lg font-bold bg-gradient-to-r from-idol-gold to-idol-pink bg-clip-text text-transparent">
              {trainee.popularity.toFixed(1)}
            </div>
          </div>
          <div className="glass-panel p-3 text-center">
            <div className="text-xs text-gray-400 mb-1">粉丝数</div>
            <div className="text-lg font-bold bg-gradient-to-r from-idol-gold to-idol-pink bg-clip-text text-transparent">
              {trainee.fans.toLocaleString()}
            </div>
          </div>
        </div>
        {trainee.companyName && (
          <div className="mt-4 p-3 rounded-lg bg-idol-purple/10 border border-idol-purple/20">
            <span className="text-sm text-gray-300">所属公司: </span>
            <span className="text-sm font-medium text-white">🏢 {trainee.companyName}</span>
          </div>
        )}
      </div>

      {trainee.recentConcerts.length > 0 && (
        <div className="glass-panel p-4">
          <h3 className="text-sm font-medium text-gray-300 mb-3">🎤 近期演出</h3>
          <div className="space-y-2">
            {trainee.recentConcerts.map((c, i) => (
              <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-white/5">
                <div>
                  <div className="text-sm text-white">{c.name}</div>
                  <div className="text-xs text-gray-400">评分 {c.rating.toFixed(1)}</div>
                </div>
                <div className="text-sm font-bold text-idol-gold">¥{c.revenue.toLocaleString()}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
