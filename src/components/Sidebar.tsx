import { NavLink } from 'react-router-dom'
import { ROLE_LABELS } from '../types'

interface SidebarProps {
  company: any
  playerName: string
  role: string | null
  currentPath: string
}

const navItems = [
  { path: '/dashboard', icon: '📊', label: '仪表盘' },
  { path: '/trainees', icon: '🌟', label: '练习生管理' },
  { path: '/concert', icon: '🎤', label: '演唱会' },
  { path: '/market', icon: '💰', label: '交易市场' },
  { path: '/reports', icon: '📈', label: '周报中心' },
  { path: '/leaderboard', icon: '🏆', label: '排行榜' },
]

export default function Sidebar({ company, playerName, role, currentPath }: SidebarProps) {
  return (
    <div className="w-64 bg-idol-card/90 backdrop-blur-md border-r border-white/5 flex flex-col">
      <div className="p-5 border-b border-white/5">
        <h1 className="text-xl font-bold bg-gradient-to-r from-idol-pink to-idol-purple bg-clip-text text-transparent">
          🌟 偶像经纪公司
        </h1>
        {company && (
          <div className="mt-2 text-sm text-gray-400">
            <div className="font-medium text-white">{company.name}</div>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-xs px-2 py-0.5 rounded bg-idol-purple/20 text-idol-purple">
                {ROLE_LABELS[role as keyof typeof ROLE_LABELS] || role}
              </span>
              <span className="text-xs text-gray-500">Lv.{company.level}</span>
            </div>
          </div>
        )}
      </div>

      <nav className="flex-1 p-3">
        {navItems.map(item => (
          <NavLink
            key={item.path}
            to={item.path}
            className={`flex items-center gap-3 px-4 py-3 rounded-lg mb-1 transition-all duration-200 ${
              currentPath === item.path
                ? 'bg-gradient-to-r from-idol-pink/20 to-idol-purple/20 text-white border-l-2 border-idol-pink'
                : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <span className="text-lg">{item.icon}</span>
            <span className="text-sm font-medium">{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-white/5">
        <div className="flex items-center gap-2 text-sm text-gray-400">
          <div className="w-8 h-8 rounded-full bg-gradient-to-r from-idol-pink to-idol-purple flex items-center justify-center text-white text-xs font-bold">
            {playerName.charAt(0)}
          </div>
          <div>
            <div className="text-white text-xs font-medium">{playerName}</div>
            <div className="text-xs text-gray-500">在线</div>
          </div>
        </div>
      </div>
    </div>
  )
}
