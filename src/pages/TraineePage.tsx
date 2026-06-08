import { useState, useEffect } from 'react'
import { api } from '../api'
import { GameState } from '../App'
import { Trainee, PATH_LABELS, TrainingPath } from '../types'
import TraineeCard from '../components/TraineeCard'

interface Props {
  gameState: GameState
  updateCompany: (company: any) => void
}

export default function TraineePage({ gameState, updateCompany }: Props) {
  const [availableTrainees, setAvailableTrainees] = useState<Trainee[]>([])
  const [myTrainees, setMyTrainees] = useState<Trainee[]>([])
  const [tab, setTab] = useState<'my' | 'recruit'>('my')
  const [loading, setLoading] = useState(false)
  const [trainingFocus, setTrainingFocus] = useState<Record<string, TrainingPath>>({})
  const [expenseDesc, setExpenseDesc] = useState('')
  const [expenseAmount, setExpenseAmount] = useState('')
  const [showExpenseForm, setShowExpenseForm] = useState<string | null>(null)
  const [pendingSignings, setPendingSignings] = useState<any[]>([])
  const [signingSubmitting, setSigningSubmitting] = useState<string | null>(null)

  const role = gameState.role as string

  useEffect(() => {
    loadData()
  }, [gameState.companyId])

  const loadData = async () => {
    setLoading(true)
    try {
      const [available, my] = await Promise.all([
        api.getAvailableTrainees(),
        api.getCompanyTrainees(gameState.companyId!),
      ])
      setAvailableTrainees(available)
      setMyTrainees(my)
    } catch (e) { /* ignore */ }
    if (role === 'ceo' && gameState.companyId) {
      try {
        const signings = await api.getPendingSignings(gameState.companyId)
        setPendingSignings(signings)
      } catch (e) { /* ignore */ }
    }
    setLoading(false)
  }

  const handleRecruit = async (traineeId: string) => {
    if (!gameState.playerId || !gameState.companyId) return
    try {
      const result = await api.recruitTrainee(gameState.playerId, traineeId, gameState.companyId)
      if (result.type === 'pending') {
        alert('签约申请已提交，等待CEO审批')
      } else {
        updateCompany(result.company)
      }
      loadData()
    } catch (e: any) {
      alert(e.message)
    }
  }

  const handleRelease = async (traineeId: string) => {
    if (!gameState.playerId || !gameState.companyId) return
    if (!confirm('确定要解约吗？需要支付违约金')) return
    try {
      const result = await api.releaseTrainee(gameState.playerId, traineeId, gameState.companyId)
      updateCompany(result.company)
      loadData()
    } catch (e: any) {
      alert(e.message)
    }
  }

  const handleTrain = async (traineeId: string) => {
    const focus = trainingFocus[traineeId] || 'allround'
    try {
      await api.trainTrainee(traineeId, focus, gameState.playerId!, gameState.companyId!)
      loadData()
    } catch (e: any) {
      alert(e.message)
    }
  }

  const handleRest = async (traineeId: string) => {
    try {
      await api.restTrainee(traineeId)
      loadData()
    } catch (e: any) {
      alert(e.message)
    }
  }

  const handleSubmitExpense = async (traineeId: string) => {
    if (!gameState.companyId || !gameState.playerId || !expenseDesc.trim() || !expenseAmount) return
    try {
      await api.submitExpense(gameState.companyId, expenseDesc.trim(), Number(expenseAmount), gameState.playerId)
      setShowExpenseForm(null)
      setExpenseDesc('')
      setExpenseAmount('')
      alert('支出申请已提交，等待财务审批')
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

  const paths: TrainingPath[] = ['vocal', 'dance', 'acting', 'variety', 'allround']

  const isCeo = role === 'ceo'
  const isAgent = role === 'agent'
  const isFinance = role === 'finance'

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-slide-up">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">🌟 练习生管理</h1>
        <button onClick={loadData} className="btn-secondary text-sm">🔄 刷新</button>
      </div>

      <div className="flex gap-2">
        <button
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
            tab === 'my' ? 'bg-gradient-to-r from-idol-pink/20 to-idol-purple/20 text-white border border-idol-pink/30' : 'text-gray-400 hover:text-white bg-white/5'
          }`}
          onClick={() => setTab('my')}
        >
          我的练习生 ({myTrainees.length})
        </button>
        {!isFinance && (
          <button
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              tab === 'recruit' ? 'bg-gradient-to-r from-idol-pink/20 to-idol-purple/20 text-white border border-idol-pink/30' : 'text-gray-400 hover:text-white bg-white/5'
            }`}
            onClick={() => setTab('recruit')}
          >
            招募市场 ({availableTrainees.length})
          </button>
        )}
      </div>

      {tab === 'my' && (
        <div className="space-y-4">
          {myTrainees.length === 0 ? (
            <div className="glass-panel p-12 text-center text-gray-500">
              还没有练习生，去招募市场签下你的第一位偶像吧！
            </div>
          ) : (
            myTrainees.map(trainee => (
              <div key={trainee.id}>
                <TraineeCard
                  trainee={trainee}
                  actions={
                    isFinance ? (
                      <div className="text-xs text-gray-400">
                        体力: {trainee.stamina} | 心情: {trainee.mood} | 综合评分: {trainee.overallRating}
                      </div>
                    ) : (
                      <>
                        <select
                          value={trainingFocus[trainee.id] || trainee.recommendedPath}
                          onChange={e => setTrainingFocus(prev => ({ ...prev, [trainee.id]: e.target.value as TrainingPath }))}
                          className="input-idol text-xs py-1 px-2 w-auto"
                        >
                          {paths.map(p => (
                            <option key={p} value={p}>{PATH_LABELS[p]}</option>
                          ))}
                        </select>
                        <button
                          onClick={() => handleTrain(trainee.id)}
                          className="btn-idol text-xs py-1 px-3"
                          disabled={trainee.stamina < 10}
                        >
                          💪 训练
                        </button>
                        <button
                          onClick={() => handleRest(trainee.id)}
                          className="btn-secondary text-xs py-1 px-3"
                        >
                          😴 休息
                        </button>
                        {isCeo && (
                          <button
                            onClick={() => handleRelease(trainee.id)}
                            className="text-xs py-1 px-3 rounded bg-red-500/20 text-red-400 hover:bg-red-500/30"
                          >
                            解约
                          </button>
                        )}
                        {isAgent && (
                          <>
                            <button
                              onClick={() => setShowExpenseForm(showExpenseForm === trainee.id ? null : trainee.id)}
                              className="text-xs py-1 px-3 rounded bg-idol-purple/20 text-idol-purple hover:bg-idol-purple/30"
                            >
                              📝 提交支出申请
                            </button>
                            {showExpenseForm === trainee.id && (
                              <div className="col-span-full flex gap-2 items-center mt-2">
                                <input
                                  type="text"
                                  value={expenseDesc}
                                  onChange={e => setExpenseDesc(e.target.value)}
                                  placeholder="支出描述"
                                  className="input-idol text-xs flex-1"
                                />
                                <input
                                  type="number"
                                  value={expenseAmount}
                                  onChange={e => setExpenseAmount(e.target.value)}
                                  placeholder="金额"
                                  className="input-idol text-xs w-24"
                                />
                                <button
                                  onClick={() => handleSubmitExpense(trainee.id)}
                                  className="btn-idol text-xs py-1 px-3"
                                  disabled={!expenseDesc.trim() || !expenseAmount}
                                >
                                  提交
                                </button>
                              </div>
                            )}
                          </>
                        )}
                      </>
                    )
                  }
                />
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'recruit' && !isFinance && (
        <div className="space-y-4">
          {isAgent && (
            <div className="glass-panel p-4 text-center text-sm text-yellow-400 border border-yellow-400/20">
              ⚠️ 签约需CEO审批 — 经纪人可发起签约申请，由CEO确认后正式签约
            </div>
          )}
          {isCeo && pendingSignings.length > 0 && (
            <div className="glass-panel p-4">
              <h3 className="font-bold text-white mb-3">📋 待审批签约申请</h3>
              <div className="space-y-2">
                {pendingSignings.map((s: any) => (
                  <div key={s.id} className="flex items-center gap-3 bg-white/5 rounded-lg p-3">
                    <div className="flex-1">
                      <span className="font-medium text-white">{s.traineeName}</span>
                      <span className="text-xs text-idol-gold ml-2">¥{s.cost.toLocaleString()}</span>
                      <span className="text-xs text-gray-400 ml-2">申请人: {s.requestedByName}</span>
                    </div>
                    <button
                      onClick={() => handleApproveSigning(s.id)}
                      className="text-xs py-1 px-3 rounded bg-green-500/20 text-green-400 hover:bg-green-500/30"
                    >
                      批准签约
                    </button>
                    <button
                      onClick={() => handleRejectSigning(s.id)}
                      className="text-xs py-1 px-3 rounded bg-red-500/20 text-red-400 hover:bg-red-500/30"
                    >
                      拒绝
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
          {loading ? (
            <div className="text-center py-12 text-gray-500">加载中...</div>
          ) : availableTrainees.length === 0 ? (
            <div className="glass-panel p-12 text-center text-gray-500">
              暂无可招募的练习生
            </div>
          ) : (
            availableTrainees.map(trainee => (
              <TraineeCard
                key={trainee.id}
                trainee={trainee}
                actions={
                  isCeo ? (
                    <button
                      onClick={() => handleRecruit(trainee.id)}
                      className="btn-idol text-xs py-1 px-3"
                      disabled={!gameState.companyId || (gameState.company?.funds || 0) < trainee.salary * 6}
                    >
                      ✍️ 签约 (¥{(trainee.salary * 6).toLocaleString()})
                    </button>
                  ) : isAgent ? (
                    <button
                      onClick={() => handleRecruit(trainee.id)}
                      className="text-xs py-1 px-3 rounded bg-idol-purple/20 text-idol-purple hover:bg-idol-purple/30"
                      disabled={!gameState.companyId || (gameState.company?.funds || 0) < trainee.salary * 6 || signingSubmitting === trainee.id}
                    >
                      {signingSubmitting === trainee.id ? '提交中...' : '📝 申请签约 (¥' + (trainee.salary * 6).toLocaleString() + ')'}
                    </button>
                  ) : null
                }
              />
            ))
          )}
        </div>
      )}
    </div>
  )
}
