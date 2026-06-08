import { useState } from 'react'

interface Props {
  onLogin: (name: string) => void
}

export default function LoginScreen({ onLogin }: Props) {
  const [name, setName] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (name.trim()) onLogin(name.trim())
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-idol-dark via-idol-card to-idol-surface">
      <div className="w-full max-w-md p-8">
        <div className="text-center mb-8">
          <h1 className="text-5xl font-bold mb-4">
            <span className="bg-gradient-to-r from-idol-pink via-idol-purple to-idol-blue bg-clip-text text-transparent">
              🌟 虚拟偶像经纪公司
            </span>
          </h1>
          <p className="text-gray-400 text-lg">
            创建你的经纪公司，培养顶级偶像！
          </p>
        </div>

        <form onSubmit={handleSubmit} className="glass-panel p-8 gradient-border">
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-300 mb-2">玩家昵称</label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              className="input-idol text-lg"
              placeholder="输入你的昵称..."
              maxLength={20}
              autoFocus
            />
          </div>
          <button
            type="submit"
            className="btn-idol w-full py-3 text-lg"
            disabled={!name.trim()}
          >
            进入游戏
          </button>
        </form>

        <div className="mt-8 grid grid-cols-3 gap-4 text-center">
          <div className="glass-panel p-4">
            <div className="text-2xl mb-2">🎤</div>
            <div className="text-xs text-gray-400">演唱会</div>
          </div>
          <div className="glass-panel p-4">
            <div className="text-2xl mb-2">🌟</div>
            <div className="text-xs text-gray-400">培养偶像</div>
          </div>
          <div className="glass-panel p-4">
            <div className="text-2xl mb-2">💰</div>
            <div className="text-xs text-gray-400">合约交易</div>
          </div>
        </div>
      </div>
    </div>
  )
}
