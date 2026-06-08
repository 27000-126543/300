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
    setLoading(false)
  }

  const handleRecruit = async (traineeId: string) => {
    if (!gameState.playerId || !gameState.companyId) return
    try {
      const result = await api.recruitTrainee(gameState.playerId, traineeId, gameState.companyId)
      updateCompany(result.company)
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
      await api.trainTrainee(traineeId, focus)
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

  const paths: TrainingPath[] = ['vocal', 'dance', 'acting', 'variety', 'allround']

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
        <button
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
            tab === 'recruit' ? 'bg-gradient-to-r from-idol-pink/20 to-idol-purple/20 text-white border border-idol-pink/30' : 'text-gray-400 hover:text-white bg-white/5'
          }`}
          onClick={() => setTab('recruit')}
        >
          招募市场 ({availableTrainees.length})
        </button>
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
                      <button
                        onClick={() => handleRelease(trainee.id)}
                        className="text-xs py-1 px-3 rounded bg-red-500/20 text-red-400 hover:bg-red-500/30"
                      >
                        解约
                      </button>
                    </>
                  }
                />
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'recruit' && (
        <div className="space-y-4">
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
                  <>
                    <button
                      onClick={() => handleRecruit(trainee.id)}
                      className="btn-idol text-xs py-1 px-3"
                      disabled={!gameState.companyId || (gameState.company?.funds || 0) < trainee.salary * 6}
                    >
                      ✍️ 签约 (¥{(trainee.salary * 6).toLocaleString()})
                    </button>
                  </>
                }
              />
            ))
          )}
        </div>
      )}
    </div>
  )
}
