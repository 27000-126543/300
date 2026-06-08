import { useState } from 'react'

interface Props {
  onCreateCompany: (name: string) => void
  playerName: string
}

export default function AgencyPage({ onCreateCompany, playerName }: Props) {
  const [companyName, setCompanyName] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (companyName.trim()) onCreateCompany(companyName.trim())
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-idol-dark via-idol-card to-idol-surface">
      <div className="w-full max-w-lg p-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">欢迎，{playerName}！</h1>
          <p className="text-gray-400">创建你的经纪公司，开启偶像帝国之旅</p>
        </div>

        <form onSubmit={handleSubmit} className="glass-panel p-8 gradient-border">
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-300 mb-2">公司名称</label>
            <input
              type="text"
              value={companyName}
              onChange={e => setCompanyName(e.target.value)}
              className="input-idol text-lg"
              placeholder="例如：星耀娱乐、梦幻事务所..."
              maxLength={20}
              autoFocus
            />
          </div>
          <button
            type="submit"
            className="btn-idol w-full py-3 text-lg"
            disabled={!companyName.trim()}
          >
            🏢 创建公司
          </button>

          <div className="mt-6 text-xs text-gray-500 text-center">
            创建公司将获得 ¥500,000 启动资金
          </div>
        </form>

        <div className="mt-8 grid grid-cols-2 gap-4 text-sm">
          <div className="glass-panel p-4">
            <div className="text-idol-pink font-bold mb-1">CEO 权限</div>
            <div className="text-xs text-gray-400">审批签约/解约，管理公司方向</div>
          </div>
          <div className="glass-panel p-4">
            <div className="text-idol-blue font-bold mb-1">经纪人权限</div>
            <div className="text-xs text-gray-400">安排行程，管理训练计划</div>
          </div>
        </div>
      </div>
    </div>
  )
}
