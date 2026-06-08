import { Company, Trainee, Concert, RandomEvent, TradeItem, WeeklyReport, LeaderboardEntry, CompanyMember, UserRole } from '../src/types.js'

interface PendingExpense {
  id: string
  companyId: string
  description: string
  amount: number
  requestedBy: string
  requestedAt: number
  status: 'pending' | 'approved' | 'rejected'
}

interface PendingSigning {
  id: string
  companyId: string
  traineeId: string
  traineeName: string
  cost: number
  requestedBy: string
  requestedByName: string
  requestedAt: number
  status: 'pending' | 'approved' | 'rejected'
}

interface Store {
  companies: Map<string, Company>
  trainees: Map<string, Trainee>
  concerts: Map<string, Concert>
  events: RandomEvent[]
  trades: Map<string, TradeItem>
  reports: Map<string, WeeklyReport[]>
  players: Map<string, { id: string; name: string; companyId: string | null; role: UserRole }>
  announcements: { id: string; message: string; timestamp: number }[]
  dailyConcertId: string | null
  gameDay: number
  pendingExpenses: PendingExpense[]
  pendingSignings: PendingSigning[]
}

const store: Store = {
  companies: new Map(),
  trainees: new Map(),
  concerts: new Map(),
  events: [],
  trades: new Map(),
  reports: new Map(),
  players: new Map(),
  announcements: [],
  dailyConcertId: null,
  gameDay: 1,
  pendingExpenses: [],
  pendingSignings: [],
}

export function getStore() { return store }

export function addCompany(company: Company) {
  store.companies.set(company.id, company)
}

export function getCompany(id: string) {
  return store.companies.get(id)
}

export function updateCompany(id: string, updates: Partial<Company>) {
  const company = store.companies.get(id)
  if (company) {
    Object.assign(company, updates)
    store.companies.set(id, company)
  }
  return company
}

export function addTrainee(trainee: Trainee) {
  store.trainees.set(trainee.id, trainee)
}

export function getTrainee(id: string) {
  return store.trainees.get(id)
}

export function updateTrainee(id: string, updates: Partial<Trainee>) {
  const trainee = store.trainees.get(id)
  if (trainee) {
    Object.assign(trainee, updates)
    store.trainees.set(id, trainee)
  }
  return trainee
}

export function getTraineesByCompany(companyId: string) {
  return Array.from(store.trainees.values()).filter(t => t.companyId === companyId)
}

export function getAvailableTrainees() {
  return Array.from(store.trainees.values()).filter(t => t.companyId === null)
}

export function addConcert(concert: Concert) {
  store.concerts.set(concert.id, concert)
}

export function getConcert(id: string) {
  return store.concerts.get(id)
}

export function updateConcert(id: string, updates: Partial<Concert>) {
  const concert = store.concerts.get(id)
  if (concert) {
    Object.assign(concert, updates)
    store.concerts.set(id, concert)
  }
  return concert
}

export function getActiveConcerts() {
  return Array.from(store.concerts.values()).filter(c => c.status === 'live')
}

export function addEvent(event: RandomEvent) {
  store.events.push(event)
}

export function getUnresolvedEvents() {
  return store.events.filter(e => !e.resolved)
}

export function resolveEvent(id: string) {
  const event = store.events.find(e => e.id === id)
  if (event) event.resolved = true
  return event
}

export function addTrade(trade: TradeItem) {
  store.trades.set(trade.id, trade)
}

export function getTrade(id: string) {
  return store.trades.get(id)
}

export function updateTrade(id: string, updates: Partial<TradeItem>) {
  const trade = store.trades.get(id)
  if (trade) {
    Object.assign(trade, updates)
    store.trades.set(id, trade)
  }
  return trade
}

export function getActiveTrades() {
  return Array.from(store.trades.values()).filter(t => t.status === 'listed')
}

export function addReport(companyId: string, report: WeeklyReport) {
  const reports = store.reports.get(companyId) || []
  reports.push(report)
  store.reports.set(companyId, reports)
}

export function getReports(companyId: string) {
  return store.reports.get(companyId) || []
}

export function addPlayer(player: { id: string; name: string; companyId: string | null; role: UserRole }) {
  store.players.set(player.id, player)
}

export function getPlayer(id: string) {
  return store.players.get(id)
}

export function updatePlayer(id: string, updates: Partial<{ id: string; name: string; companyId: string | null; role: UserRole }>) {
  const player = store.players.get(id)
  if (player) {
    Object.assign(player, updates)
    store.players.set(id, player)
  }
  return player
}

export function addAnnouncement(message: string) {
  store.announcements.push({
    id: `ann_${Date.now()}`,
    message,
    timestamp: Date.now(),
  })
}

export function getAnnouncements(limit = 50) {
  return store.announcements.slice(-limit)
}

export function getLeaderboard(type: 'assets' | 'popularity' | 'concert'): LeaderboardEntry[] {
  const companies = Array.from(store.companies.values())
  switch (type) {
    case 'assets':
      return companies
        .sort((a, b) => b.totalAssets - a.totalAssets)
        .slice(0, 50)
        .map((c, i) => ({ rank: i + 1, id: c.id, name: c.name, value: c.totalAssets, extra: { traineeCount: c.traineeIds.length } }))
    case 'popularity': {
      const trainees = Array.from(store.trainees.values())
        .filter(t => t.companyId)
        .sort((a, b) => b.popularity - a.popularity)
        .slice(0, 50)
      return trainees.map((t, i) => ({
        rank: i + 1,
        id: t.id,
        name: t.name,
        value: t.popularity,
        extra: { companyId: t.companyId, overall: t.overallRating },
      }))
    }
    case 'concert':
      return companies
        .sort((a, b) => b.concertRevenue - a.concertRevenue)
        .slice(0, 50)
        .map((c, i) => ({ rank: i + 1, id: c.id, name: c.name, value: c.concertRevenue }))
    default:
      return []
  }
}

export function advanceDay() {
  store.gameDay++
  for (const trainee of store.trainees.values()) {
    trainee.stamina = Math.min(100, trainee.stamina + 15)
    trainee.mood = Math.min(100, trainee.mood + 5)
    if (trainee.status === 'training') {
      trainee.stamina = Math.max(0, trainee.stamina - 10)
      trainee.mood = Math.max(0, trainee.mood - 3)
    }
  }
}

export function getGameDay() { return store.gameDay }

export function setDailyConcertId(id: string | null) {
  store.dailyConcertId = id
}

export function addPendingExpense(expense: PendingExpense) {
  store.pendingExpenses.push(expense)
}

export function getPendingExpenses(companyId: string) {
  return store.pendingExpenses.filter(e => e.companyId === companyId && e.status === 'pending')
}

export function approveExpense(id: string) {
  const expense = store.pendingExpenses.find(e => e.id === id)
  if (expense) {
    expense.status = 'approved'
    const company = store.companies.get(expense.companyId)
    if (company) {
      company.funds -= expense.amount
      company.totalAssets -= expense.amount
      store.companies.set(expense.companyId, company)
    }
  }
  return expense
}

export function rejectExpense(id: string) {
  const expense = store.pendingExpenses.find(e => e.id === id)
  if (expense) expense.status = 'rejected'
  return expense
}

export function addPendingSigning(signing: PendingSigning) {
  store.pendingSignings.push(signing)
}

export function getPendingSignings(companyId: string) {
  return store.pendingSignings.filter(s => s.companyId === companyId && s.status === 'pending')
}

export function getPendingSigning(id: string) {
  return store.pendingSignings.find(s => s.id === id)
}
