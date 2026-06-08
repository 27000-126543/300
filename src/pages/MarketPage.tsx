import { useState, useEffect } from 'react'
import { api } from '../api'
import { GameState } from '../App'
import { TradeItem, Trainee } from '../types'

interface Props {
  gameState: GameState
  updateCompany: (company: any) => void
}

export default function MarketPage({ gameState, updateCompany }: Props) {
  const [trades, setTrades] = useState<TradeItem[]>([])
  const [myTrainees, setMyTrainees] = useState<Trainee[]>([])
  const [tab, setTab] = useState<'browse' | 'sell'>('browse')
  const [sellType, setSellType] = useState<'contract' | 'copyright'>('contract')
  const [sellTraineeId, setSellTraineeId] = useState('')
  const [sellName, setSellName] = useState('')
  const [sellDesc, setSellDesc] = useState('')

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      const [t, mt] = await Promise.all([
        api.getTrades(),
        gameState.companyId ? api.getCompanyTrainees(gameState.companyId) : Promise.resolve([]),
      ])
      setTrades(t)
      setMyTrainees(mt)
    } catch (e) { /* ignore */ }
  }

  const handleBuy = async (tradeId: string) => {
    if (!gameState.companyId) return
    if (!confirm('确定购买吗？')) return
    try {
      await api.buyTrade(tradeId, gameState.companyId)
      updateCompany(await api.getCompany(gameState.companyId))
      loadData()
    } catch (e: any) {
      alert(e.message)
    }
  }

  const handleSell = async () => {
    if (!gameState.playerId || !gameState.companyId) return
    if (!sellName.trim()) { alert('请填写名称'); return }
    try {
      await api.listTrade(
        gameState.playerId,
        gameState.companyId,
        sellType,
        sellType === 'contract' ? sellTraineeId : undefined,
        sellName,
        sellDesc || `${sellType === 'contract' ? '合约' : '版权'}出售`,
      )
      setSellName('')
      setSellDesc('')
      setSellTraineeId('')
      loadData()
    } catch (e: any) {
      alert(e.message)
    }
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-slide-up">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">💰 交易市场</h1>
        <button onClick={loadData} className="btn-secondary text-sm">🔄 刷新</button>
      </div>

      <div className="flex gap-2">
        <button
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
            tab === 'browse' ? 'bg-gradient-to-r from-idol-pink/20 to-idol-purple/20 text-white border border-idol-pink/30' : 'text-gray-400 hover:text-white bg-white/5'
          }`}
          onClick={() => setTab('browse')}
        >
          🛒 浏览市场
        </button>
        <button
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
            tab === 'sell' ? 'bg-gradient-to-r from-idol-pink/20 to-idol-purple/20 text-white border border-idol-pink/30' : 'text-gray-400 hover:text-white bg-white/5'
          }`}
          onClick={() => setTab('sell')}
        >
          📋 上架交易
        </button>
      </div>

      {tab === 'browse' && (
        <div className="space-y-4">
          {trades.length === 0 ? (
            <div className="glass-panel p-12 text-center text-gray-500">暂无在售物品</div>
          ) : (
            trades.map(trade => (
              <div key={trade.id} className="glass-panel p-4 gradient-border">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`text-xs px-2 py-0.5 rounded ${
                        trade.type === 'contract' ? 'bg-idol-pink/20 text-idol-pink' : 'bg-idol-gold/20 text-idol-gold'
                      }`}>
                        {trade.type === 'contract' ? '合约' : '版权'}
                      </span>
                      <span className="font-bold text-white">{trade.name}</span>
                    </div>
                    <div className="text-xs text-gray-400 mb-2">{trade.description}</div>
                    <div className="flex items-center gap-4 text-xs text-gray-500">
                      <span>建议区间: ¥{trade.suggestedMin.toLocaleString()} ~ ¥{trade.suggestedMax.toLocaleString()}</span>
                      <span>7日均价: ¥{Math.round((trade.suggestedMin + trade.suggestedMax) / 2).toLocaleString()}</span>
                    </div>
                  </div>
                  <div className="text-right ml-4">
                    <div className="text-xl font-bold text-idol-gold">¥{trade.currentPrice.toLocaleString()}</div>
                    <button
                      onClick={() => handleBuy(trade.id)}
                      className="btn-idol text-sm mt-2"
                      disabled={!gameState.companyId || (gameState.company?.funds || 0) < trade.currentPrice}
                    >
                      💰 购买
                    </button>
                  </div>
                </div>

                {trade.priceHistory.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-white/5">
                    <div className="text-xs text-gray-500 mb-1">近7天价格走势</div>
                    <div className="flex items-end gap-1 h-12">
                      {trade.priceHistory.map((p, i) => {
                        const max = Math.max(...trade.priceHistory.map(x => x.price))
                        const min = Math.min(...trade.priceHistory.map(x => x.price))
                        const range = max - min || 1
                        const height = ((p.price - min) / range) * 100
                        return (
                          <div key={i} className="flex-1 flex flex-col items-center">
                            <div
                              className="w-full rounded-t bg-gradient-to-t from-idol-pink/40 to-idol-purple/40"
                              style={{ height: `${Math.max(10, height)}%` }}
                            />
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'sell' && (
        <div className="glass-panel p-6 max-w-lg">
          <h3 className="font-bold text-white mb-4">上架交易</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-gray-300 mb-1">交易类型</label>
              <div className="flex gap-2">
                <button
                  className={`px-4 py-2 rounded-lg text-sm ${sellType === 'contract' ? 'bg-idol-pink/20 text-idol-pink border border-idol-pink/30' : 'bg-white/5 text-gray-400'}`}
                  onClick={() => setSellType('contract')}
                >
                  合约
                </button>
                <button
                  className={`px-4 py-2 rounded-lg text-sm ${sellType === 'copyright' ? 'bg-idol-gold/20 text-idol-gold border border-idol-gold/30' : 'bg-white/5 text-gray-400'}`}
                  onClick={() => setSellType('copyright')}
                >
                  版权
                </button>
              </div>
            </div>

            {sellType === 'contract' && (
              <div>
                <label className="block text-sm text-gray-300 mb-1">选择练习生</label>
                <select
                  value={sellTraineeId}
                  onChange={e => {
                    setSellTraineeId(e.target.value)
                    const t = myTrainees.find(t => t.id === e.target.value)
                    if (t) setSellName(`${t.name} 合约`)
                  }}
                  className="input-idol text-sm"
                >
                  <option value="">选择练习生...</option>
                  {myTrainees.map(t => (
                    <option key={t.id} value={t.id}>{t.name} (实力:{t.overallRating})</option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-sm text-gray-300 mb-1">物品名称</label>
              <input
                value={sellName}
                onChange={e => setSellName(e.target.value)}
                className="input-idol text-sm"
                placeholder="输入名称..."
              />
            </div>

            <div>
              <label className="block text-sm text-gray-300 mb-1">描述</label>
              <textarea
                value={sellDesc}
                onChange={e => setSellDesc(e.target.value)}
                className="input-idol text-sm h-20 resize-none"
                placeholder="描述..."
              />
            </div>

            <button
              onClick={handleSell}
              className="btn-idol w-full"
              disabled={!sellName.trim() || (sellType === 'contract' && !sellTraineeId)}
            >
              📋 上架到市场
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
