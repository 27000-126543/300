export type UserRole = 'ceo' | 'agent' | 'finance'

export interface Trainee {
  id: string
  name: string
  age: number
  gender: 'male' | 'female'
  avatar: string
  talent: TalentProfile
  attributes: Attributes
  stamina: number
  mood: number
  fans: number
  popularity: number
  overallRating: number
  potentialScore: number
  recommendedPath: TrainingPath
  trainingHistory: TrainingRecord[]
  companyId: string | null
  contractExpiry: number | null
  salary: number
  status: 'available' | 'training' | 'resting' | 'performing'
}

export interface TalentProfile {
  vocal: number
  dance: number
  acting: number
  variety: number
  visual: number
  charisma: number
}

export interface Attributes {
  vocal: number
  dance: number
  acting: number
  variety: number
  visual: number
  charisma: number
  stamina: number
  expression: number
}

export type TrainingPath = 'vocal' | 'dance' | 'acting' | 'variety' | 'allround'

export interface TrainingRecord {
  type: string
  date: number
  staminaCost: number
  attributeGains: Partial<Attributes>
}

export interface Company {
  id: string
  name: string
  ceoId: string
  members: CompanyMember[]
  funds: number
  totalAssets: number
  traineeIds: string[]
  concertRevenue: number
  createdAt: number
  level: number
  reputation: number
}

export interface CompanyMember {
  userId: string
  name: string
  role: UserRole
  joinedAt: number
}

export interface PerformerStats {
  fansGrowth: number
  supportContributed: number
  revenueContributed: number
}

export interface Concert {
  id: string
  name: string
  hostCompanyId: string
  jointCompanyIds: string[]
  performerIds: string[]
  startTime: number
  endTime: number
  status: 'preparing' | 'live' | 'ended'
  fansCount: number
  supportValue: number
  danmaku: Danmaku[]
  revenue: number
  rating: number
  performerStats: Record<string, PerformerStats>
}

export interface Danmaku {
  id: string
  userId: string
  userName: string
  content: string
  timestamp: number
  color: string
}

export interface RandomEvent {
  id: string
  type: 'viral' | 'scandal' | 'discovery' | 'opportunity'
  title: string
  description: string
  targetId: string
  targetType: 'trainee' | 'company'
  effects: EventEffect[]
  timestamp: number
  resolved: boolean
}

export interface EventEffect {
  attribute: string
  value: number
}

export interface TradeItem {
  id: string
  type: 'contract' | 'copyright'
  sellerId: string
  sellerCompanyId: string
  traineeId?: string
  name: string
  description: string
  suggestedMin: number
  suggestedMax: number
  currentPrice: number
  priceHistory: { date: number; price: number }[]
  status: 'listed' | 'sold' | 'cancelled'
  createdAt: number
}

export interface WeeklyReport {
  companyId: string
  week: number
  idolRadarData: { attribute: string; value: number }[]
  fansGrowth: { date: string; fans: number }[]
  revenueTrend: { date: string; revenue: number }[]
  totalRevenue: number
  totalExpense: number
  netProfit: number
  topPerformers: { name: string; rating: number }[]
  events: RandomEvent[]
}

export interface LeaderboardEntry {
  rank: number
  id: string
  name: string
  value: number
  extra?: Record<string, any>
}

export interface GameAction {
  type: string
  payload: any
  timestamp: number
  playerId: string
}

export const TALENT_KEYS: (keyof TalentProfile)[] = ['vocal', 'dance', 'acting', 'variety', 'visual', 'charisma']
export const ATTR_KEYS: (keyof Attributes)[] = ['vocal', 'dance', 'acting', 'variety', 'visual', 'charisma', 'stamina', 'expression']

export const ATTR_LABELS: Record<string, string> = {
  vocal: '声乐',
  dance: '舞蹈',
  acting: '演技',
  variety: '综艺',
  visual: '颜值',
  charisma: '魅力',
  stamina: '体力',
  expression: '表现力',
}

export const PATH_LABELS: Record<TrainingPath, string> = {
  vocal: '声乐路线',
  dance: '舞蹈路线',
  acting: '演技路线',
  variety: '综艺路线',
  allround: '全能路线',
}

export const ROLE_LABELS: Record<UserRole, string> = {
  ceo: 'CEO',
  agent: '经纪人',
  finance: '财务',
}

export const EVENT_TYPE_LABELS: Record<RandomEvent['type'], string> = {
  viral: '爆红',
  scandal: '丑闻',
  discovery: '星探发现',
  opportunity: '机遇',
}
