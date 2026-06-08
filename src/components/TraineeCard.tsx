import { Trainee, ATTR_LABELS, PATH_LABELS, TALENT_KEYS } from '../types'

interface Props {
  trainee: Trainee
  compact?: boolean
  actions?: React.ReactNode
}

const attrColors: Record<string, string> = {
  vocal: '#ff6b9d',
  dance: '#c44dff',
  acting: '#4d9dff',
  variety: '#ffd700',
  visual: '#44ff88',
  charisma: '#ff8844',
}

export default function TraineeCard({ trainee, compact, actions }: Props) {
  if (compact) {
    return (
      <div className="glass-panel p-3 card-glow transition-all duration-300">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-r from-idol-pink to-idol-purple flex items-center justify-center text-white text-sm font-bold">
            {trainee.name.charAt(0)}
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-medium text-sm truncate">{trainee.name}</div>
            <div className="text-xs text-gray-400">
              综合实力 <span className="text-idol-gold">{trainee.overallRating}</span>
              {' · '}
              潜力 <span className="text-idol-purple">{trainee.potentialScore}</span>
            </div>
          </div>
          {actions}
        </div>
      </div>
    )
  }

  return (
    <div className="glass-panel p-4 card-glow transition-all duration-300 gradient-border">
      <div className="flex items-start gap-4 mb-3">
        <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-idol-pink/30 to-idol-purple/30 flex items-center justify-center text-2xl">
          {trainee.gender === 'female' ? '👧' : '👦'}
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h3 className="font-bold text-lg">{trainee.name}</h3>
            <span className={`text-xs px-2 py-0.5 rounded ${
              trainee.potentialScore >= 80 ? 'bg-yellow-500/20 text-yellow-400' :
              trainee.potentialScore >= 60 ? 'bg-green-500/20 text-green-400' :
              'bg-gray-500/20 text-gray-400'
            }`}>
              {trainee.potentialScore >= 80 ? 'SSR' : trainee.potentialScore >= 60 ? 'SR' : 'R'}
            </span>
            <span className="text-xs text-gray-400">{trainee.age}岁</span>
          </div>
          <div className="flex items-center gap-3 text-xs text-gray-400 mt-1">
            <span>推荐路线: <span className="text-idol-blue">{PATH_LABELS[trainee.recommendedPath]}</span></span>
            <span>粉丝: <span className="text-idol-pink">{trainee.fans.toLocaleString()}</span></span>
            <span>人气: <span className="text-idol-gold">{trainee.popularity}</span></span>
          </div>
        </div>
        <div className="text-right">
          <div className="text-2xl font-bold bg-gradient-to-r from-idol-pink to-idol-purple bg-clip-text text-transparent">
            {trainee.overallRating}
          </div>
          <div className="text-xs text-gray-400">综合实力</div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-1 mb-3">
        {TALENT_KEYS.map(key => (
          <div key={key} className="flex items-center gap-2 text-xs">
            <span className="w-10 text-gray-400">{ATTR_LABELS[key]}</span>
            <div className="flex-1 stat-bar h-2">
              <div
                className="stat-bar-fill"
                style={{
                  width: `${(trainee.attributes as any)[key]}%`,
                  background: `linear-gradient(90deg, ${attrColors[key]}88, ${attrColors[key]})`,
                }}
              />
            </div>
            <span className="w-6 text-right text-gray-300">{(trainee.attributes as any)[key].toFixed(0)}</span>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-4 mb-3">
        <div className="flex items-center gap-1 text-xs flex-1">
          <span className="text-gray-400">体力</span>
          <div className="flex-1 stat-bar h-2">
            <div className="stat-bar-fill bg-green-500" style={{ width: `${trainee.stamina}%` }} />
          </div>
          <span className="text-green-400">{trainee.stamina}</span>
        </div>
        <div className="flex items-center gap-1 text-xs flex-1">
          <span className="text-gray-400">心情</span>
          <div className="flex-1 stat-bar h-2">
            <div className="stat-bar-fill bg-yellow-500" style={{ width: `${trainee.mood}%` }} />
          </div>
          <span className="text-yellow-400">{trainee.mood}</span>
        </div>
      </div>

      {actions && <div className="flex gap-2 flex-wrap">{actions}</div>}
    </div>
  )
}
