import { useState, useEffect } from 'react'
import { api } from '../api'
import { GameState } from '../App'
import { Trainee } from '../types'
import TraineeCard from '../components/TraineeCard'

interface Props {
  gameState: GameState
  updateCompany: (company: any) => void
}

export default function Dashboard({ gameState, updateCompany }: Props) {
  const [announcements, setAnnouncements] = useState<any[]>([])
  const [trainees, setTrainees] = useState<Trainee[]>([])
  const [events, setEvents] = useState<any[]>([])
  const [inviteName, setInviteName] = useState('')
  const [inviteRole, setInviteRole] = useState('agent')
  const [inviteLoading, setInviteLoading] = useState(false)
  const [pendingExpenses, setPendingExpenses] = useState<any[]>([])
  const [pendingSignings, setPendingSignings] = useState<any[]>([])
  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      const [ann, evts] = await Promise.all([
        api.getAnnouncements(),
        api.getEvents(),
      ])
      setAnnouncements(ann)
      setEvents(evts.slice(-10))
    } catch (e) { /* ignore */ }

    if (gameState.companyId) {
      try {
        const t = await api.getCompanyTrainees(gameState.companyId)
        setTrainees(t)
      } catch (e) { /* ignore */ }
      if (gameState.role === 'finance') {
        try {
          const expenses = await api.getPendingExpenses(gameState.companyId)
          setPendingExpenses(expenses)
        } catch (e) { /* ignore */ }
      }
      if (gameState.role === 'ceo') {
        try {
          const signings = await api.getPendingSignings(gameState.companyId)
          setPendingSignings(signings)
        } catch (e) { /* ignore */ }
      }
    }
  }

  const handleInvite = async () => {
    if (!gameState.companyId || !gameState.playerId || !inviteName.trim()) return
    setInviteLoading(true)
    try {
      const company = await api.inviteMember(gameState.companyId, gameState.playerId, inviteName.trim(), inviteRole)
      updateCompany(company)
      setInviteName('')
      alert('邀请成功！')
    } catch (e: any) {
      alert(e.message)
    }
    setInviteLoading(false)
  }

  const handleApproveExpense = async (expenseId: string) => {
    if (!gameState.playerId) return
    try {
      const result = await api.approveExpense(expenseId, gameState.playerId)
      if (result.company) updateCompany(result.company)
      loadData()
    } catch (e: any) {
      alert(e.message)
    }
  }

  const handleRejectExpense = async (expenseId: string) => {
    if (!gameState.playerId) return
    try {
      await api.rejectExpense(expenseId, gameState.playerId)
      loadData()
    } catch (e: any) {
      alert(e.message)
    }
  }

  const handleApproveSigning = async (signingId: string) => {
    if (!gameState.playerId) return
    try {
      const result = await api.approveSigning(signingId, gameState.playerId)
      if (result.company) updateCompany(result.company)
      loadData()
    } catch (e: any) {
      alert(e.message)
    }
  }

  const handleRejectSigning = async (signingId: string) => {
    if (!gameState.playerId) return
    try {
      await api.rejectSigning(signingId, gameState.playerId)
      loadData()
    } catch (e: any) {
      alert(e.message)
    }
  }

  const company = gameState.company
  if (!company) return null

  const topTrainee = trainees.length > 0
    ? trainees.reduce((a, b) => a.overallRating > b.overallRating ? a : b)
    : null

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-slide-up">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">仪表盘</h1>
          <p className="text-gray-400 text-sm mt-1">{company.name} · 第{Math.floor((Date.now() - company.createdAt) / 86400000) + 1}天</p>
        </div>
        <button onClick={loadData} className="btn-secondary text-sm">🔄 刷新</button>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <div className="glass-panel p-5 gradient-border">
          <div className="text-gray-400 text-sm mb-1">公司资金</div>
          <div className="text-2xl font-bold text-idol-gold">¥{company.funds?.toLocaleString()}</div>
          <div className="text-xs text-gray-500 mt-1">总资产: ¥{company.totalAssets?.toLocaleString()}</div>
        </div>
        <div className="glass-panel p-5 gradient-border">
          <div className="text-gray-400 text-sm mb-1">练习生</div>
          <div className="text-2xl font-bold text-idol-pink">{company.traineeIds?.length || 0}</div>
          <div className="text-xs text-gray-500 mt-1">人数</div>
        </div>
        <div className="glass-panel p-5 gradient-border">
          <div className="text-gray-400 text-sm mb-1">演唱会收入</div>
          <div className="text-2xl font-bold text-idol-blue">¥{company.concertRevenue?.toLocaleString()}</div>
          <div className="text-xs text-gray-500 mt-1">累计</div>
        </div>
        <div className="glass-panel p-5 gradient-border">
          <div className="text-gray-400 text-sm mb-1">公司声望</div>
          <div className="text-2xl font-bold text-idol-purple">{company.reputation}</div>
          <div className="text-xs text-gray-500 mt-1">等级 Lv.{company.level}</div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 space-y-6">
          {topTrainee && (
            <div>
              <h2 className="text-lg font-bold text-white mb-3">🌟 明星练习生</h2>
              <TraineeCard trainee={topTrainee} />
            </div>
          )}

          <div>
            <h2 className="text-lg font-bold text-white mb-3">📋 公司公告</h2>
            <div className="glass-panel p-4 space-y-2 max-h-64 overflow-y-auto">
              {announcements.length === 0 ? (
                <div className="text-gray-500 text-sm text-center py-4">暂无公告</div>
              ) : (
                announcements.reverse().map((ann: any) => (
                  <div key={ann.id} className="text-sm border-b border-white/5 pb-2">
                    <span className="text-gray-400">{new Date(ann.timestamp).toLocaleTimeString()}</span>
                    {' '}
                    <span className="text-gray-200">{ann.message}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div>
            <h2 className="text-lg font-bold text-white mb-3">🎭 近期事件</h2>
            <div className="glass-panel p-4 space-y-2 max-h-64 overflow-y-auto">
              {events.length === 0 ? (
                <div className="text-gray-500 text-sm text-center py-4">暂无事件</div>
              ) : (
                events.map((evt: any) => (
                  <div key={evt.id} className={`text-sm p-2 rounded ${
                    evt.type === 'viral' ? 'bg-yellow-500/10' :
                    evt.type === 'scandal' ? 'bg-red-500/10' :
                    evt.type === 'discovery' ? 'bg-green-500/10' :
                    'bg-blue-500/10'
                  }`}>
                    <div className="font-medium">{evt.title}</div>
                    <div className="text-xs text-gray-400 mt-1">{evt.description}</div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div>
            <h2 className="text-lg font-bold text-white mb-3">👥 公司成员</h2>
            <div className="glass-panel p-4 space-y-2">
              {company.members?.map((m: any) => (
                <div key={m.userId} className="flex items-center gap-2 text-sm">
                  <span className={`px-2 py-0.5 rounded text-xs ${
                    m.role === 'ceo' ? 'bg-idol-gold/20 text-idol-gold' :
                    m.role === 'agent' ? 'bg-idol-blue/20 text-idol-blue' :
                    'bg-idol-purple/20 text-idol-purple'
                  }`}>
                    {m.role === 'ceo' ? 'CEO' : m.role === 'agent' ? '经纪人' : '财务'}
                  </span>
                  <span className="text-gray-200">{m.name}</span>
                </div>
              ))}
            </div>
          </div>

          {gameState.role === 'ceo' && (
            <div>
              <h2 className="text-lg font-bold text-white mb-3">📋 成员管理</h2>
              <div className="glass-panel p-4 space-y-3">
                <div className="text-sm text-gray-400 mb-2">邀请新成员</div>
                <input
                  type="text"
                  value={inviteName}
                  onChange={e => setInviteName(e.target.value)}
                  placeholder="输入玩家名称"
                  className="input-idol text-sm w-full"
                />
                <div className="flex gap-2">
                  <select
                    value={inviteRole}
                    onChange={e => setInviteRole(e.target.value)}
                    className="input-idol text-sm flex-1"
                  >
                    <option value="agent">经纪人</option>
                    <option value="finance">财务</option>
                  </select>
                  <button
                    onClick={handleInvite}
                    disabled={inviteLoading || !inviteName.trim()}
                    className="btn-idol text-xs py-2 px-4"
                  >
                    {inviteLoading ? '邀请中...' : '邀请'}
                  </button>
                </div>
              </div>
              {pendingSignings.length > 0 && (
                <div className="mt-4">
                  <h2 className="text-lg font-bold text-white mb-3">✍️ 待审批签约</h2>
                  <div className="glass-panel p-4 space-y-2">
                    {pendingSignings.map((s: any) => (
                      <div key={s.id} className="border border-white/10 rounded-lg p-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-white">{s.traineeName}</span>
                          <span className="text-sm font-bold text-idol-gold">¥{s.cost.toLocaleString()}</span>
                        </div>
                        <div className="text-xs text-gray-400">
                          申请人: {s.requestedByName} · {new Date(s.requestedAt).toLocaleString()}
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleApproveSigning(s.id)}
                            className="flex-1 text-xs py-1.5 rounded bg-green-500/20 text-green-400 hover:bg-green-500/30"
                          >
                            批准签约
                          </button>
                          <button
                            onClick={() => handleRejectSigning(s.id)}
                            className="flex-1 text-xs py-1.5 rounded bg-red-500/20 text-red-400 hover:bg-red-500/30"
                          >
                            拒绝
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {gameState.role === 'finance' && (
            <div>
              <h2 className="text-lg font-bold text-white mb-3">💰 待审核支出</h2>
              <div className="glass-panel p-4 space-y-3">
                {pendingExpenses.length === 0 ? (
                  <div className="text-gray-500 text-sm text-center py-4">暂无待审核支出</div>
                ) : (
                  pendingExpenses.map((exp: any) => (
                    <div key={exp.id} className="border border-white/10 rounded-lg p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-white">{exp.description}</span>
                        <span className="text-sm font-bold text-idol-gold">¥{exp.amount.toLocaleString()}</span>
                      </div>
                      <div className="text-xs text-gray-400">
                        申请人: {exp.requestedBy} · {new Date(exp.requestedAt).toLocaleString()}
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleApproveExpense(exp.id)}
                          className="flex-1 text-xs py-1.5 rounded bg-green-500/20 text-green-400 hover:bg-green-500/30"
                        >
                          批准
                        </button>
                        <button
                          onClick={() => handleRejectExpense(exp.id)}
                          className="flex-1 text-xs py-1.5 rounded bg-red-500/20 text-red-400 hover:bg-red-500/30"
                        >
                          驳回
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
