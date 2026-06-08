import { useState, useEffect } from 'react'
import { api } from '../api'
import { LeaderboardEntry } from '../types'

type LeaderboardType = 'assets' | 'popularity' | 'concert'

const leaderboardConfig: Record<LeaderboardType, { title: string; icon: string; unit: string; label: string }> = {
  assets: { title: '公司总资产', icon: '💰', unit: '¥', label: '总资产' },
  popularity: { title: '偶像人气', icon: '🌟', unit: '', label: '人气值' },
  concert: { title: '演唱会收益', icon: '🎤', unit: '¥', label: '收益' },
}

export default function LeaderboardPage() {
  const [type, setType] = useState<LeaderboardType>('assets')
  const [data, setData] = useState<LeaderboardEntry[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    loadLeaderboard()
  }, [type])

  const loadLeaderboard = async () => {
    setLoading(true)
    try {
      const result = await api.getLeaderboard(type)
      setData(result)
    } catch (e) { /* ignore */ }
    setLoading(false)
  }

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
            onClick={() => setType(t)}
          >
            {leaderboardConfig[t].icon} {leaderboardConfig[t].title}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-500">加载中...</div>
      ) : data.length === 0 ? (
        <div className="glass-panel p-12 text-center text-gray-500">暂无排行数据</div>
      ) : (
        <div className="space-y-2">
          {data.slice(0, 3).map((entry, i) => (
            <div
              key={entry.id}
              className={`glass-panel p-5 gradient-border ${
                i === 0 ? 'border-yellow-500/50' : i === 1 ? 'border-gray-400/50' : 'border-orange-500/50'
              }`}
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
                    <tr key={entry.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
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
    </div>
  )
}
