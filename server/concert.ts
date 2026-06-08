import { Concert, Danmaku } from '../src/types.js'
import { addConcert, getConcert, updateConcert, getStore, addAnnouncement, getCompany, updateCompany, getTrainee, updateTrainee } from './store.js'
import { maybeTriggerEvent, applyEventEffects } from './events.js'

function rand(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

export function createConcert(hostCompanyId: string, jointCompanyIds: string[] = [], performerIds: string[]): Concert {
  const host = getCompany(hostCompanyId)
  const performerStats: Record<string, { fansGrowth: number; supportContributed: number; revenueContributed: number }> = {}
  for (const pid of performerIds) {
    performerStats[pid] = { fansGrowth: 0, supportContributed: 0, revenueContributed: 0 }
  }
  const concert: Concert = {
    id: `concert_${Date.now()}_${rand(1000, 9999)}`,
    name: `${host?.name || '未知'}演唱会`,
    hostCompanyId,
    jointCompanyIds,
    performerIds,
    startTime: Date.now(),
    endTime: Date.now() + 30 * 60 * 1000,
    status: 'preparing',
    fansCount: 0,
    supportValue: 0,
    danmaku: [],
    revenue: 0,
    rating: 0,
    performerStats,
  }
  addConcert(concert)
  return concert
}

export function startConcert(concertId: string): Concert | null {
  const concert = getConcert(concertId)
  if (!concert) return null

  concert.status = 'live'
  concert.startTime = Date.now()
  concert.fansCount = 0
  concert.supportValue = 0
  concert.revenue = 0
  concert.performerStats = {}
  for (const pid of concert.performerIds) {
    concert.performerStats[pid] = { fansGrowth: 0, supportContributed: 0, revenueContributed: 0 }
  }

  updateConcert(concertId, concert)
  addAnnouncement(`🎵 演唱会「${concert.name}」正式开始！`)

  return concert
}

export function processConcertTick(concertId: string): { concert: Concert; event: any } | null {
  const concert = getConcert(concertId)
  if (!concert || concert.status !== 'live') return null

  concert.fansCount += rand(50, 500)
  concert.supportValue += rand(100, 2000)
  concert.revenue += rand(500, 5000)

  if (!concert.performerStats) concert.performerStats = {}
  const performers = concert.performerIds.map(id => getTrainee(id)).filter(Boolean)
  const totalRating = performers.reduce((sum, p) => sum + (p?.overallRating || 0), 0) || 1
  for (const performer of performers) {
    if (performer) {
      const ratio = performer.overallRating / totalRating
      const pFans = rand(10, 200)
      const pSupport = Math.round(rand(20, 400) * ratio)
      const pRevenue = Math.round(rand(100, 1000) * ratio)
      performer.fans += pFans
      performer.popularity = Math.min(100, performer.popularity + randFloat(0.1, 0.5))
      performer.mood = Math.min(100, performer.mood + 1)
      updateTrainee(performer.id, performer)
      if (!concert.performerStats[performer.id]) {
        concert.performerStats[performer.id] = { fansGrowth: 0, supportContributed: 0, revenueContributed: 0 }
      }
      concert.performerStats[performer.id].fansGrowth += pFans
      concert.performerStats[performer.id].supportContributed += pSupport
      concert.performerStats[performer.id].revenueContributed += pRevenue
    }
  }

  const randomEvent = maybeTriggerEvent()
  if (randomEvent) {
    applyEventEffects(randomEvent)
  }

  updateConcert(concertId, concert)

  return { concert, event: randomEvent }
}

function randFloat(min: number, max: number) {
  return Math.random() * (max - min) + min
}

export function addDanmaku(concertId: string, danmaku: Danmaku): Concert | null {
  const concert = getConcert(concertId)
  if (!concert) return null

  concert.danmaku = [...concert.danmaku.slice(-200), danmaku]
  concert.supportValue += rand(5, 50)
  updateConcert(concertId, concert)
  return concert
}

export function endConcert(concertId: string): Concert | null {
  const concert = getConcert(concertId)
  if (!concert) return null

  concert.status = 'ended'
  concert.endTime = Date.now()
  concert.rating = Math.min(10, concert.supportValue / 10000 + concert.fansCount / 50000)

  const totalRevenue = concert.revenue
  const allCompanies = [concert.hostCompanyId, ...concert.jointCompanyIds]
  const performerIds = concert.performerIds

  const companyScores: Record<string, number> = {}
  for (const cid of allCompanies) {
    companyScores[cid] = 0
  }
  for (const pid of performerIds) {
    const trainee = getTrainee(pid)
    if (trainee && trainee.companyId && companyScores[trainee.companyId] !== undefined) {
      companyScores[trainee.companyId] += trainee.overallRating
    }
  }

  const totalScore = Object.values(companyScores).reduce((a, b) => a + b, 0) || 1
  for (const [cid, score] of Object.entries(companyScores)) {
    const share = totalRevenue * (score / totalScore)
    const company = getCompany(cid)
    if (company) {
      company.funds += Math.round(share)
      company.concertRevenue += Math.round(share)
      company.totalAssets = company.funds + company.concertRevenue
      updateCompany(cid, company)
    }
  }

  updateConcert(concertId, concert)
  addAnnouncement(`🎉 演唱会「${concert.name}」圆满结束！总收入：¥${totalRevenue.toLocaleString()}`)

  return concert
}

export function createJointConcert(hostCompanyId: string, partnerCompanyId: string, performerIds: string[]): Concert | null {
  const host = getCompany(hostCompanyId)
  const partner = getCompany(partnerCompanyId)
  if (!host || !partner) return null

  const compatibility = calculateCompatibility(hostCompanyId, partnerCompanyId)
  const concert = createConcert(hostCompanyId, [partnerCompanyId], performerIds)
  concert.name = `${host.name} × ${partner.name} 联名演唱会`
  updateConcert(concert.id, concert)

  addAnnouncement(`🤝 ${host.name} 与 ${partner.name} 达成联名演唱会合作！匹配度：${compatibility}%`)

  return concert
}

function calculateCompatibility(companyId1: string, companyId2: string): number {
  const c1 = getCompany(companyId1)
  const c2 = getCompany(companyId2)
  if (!c1 || !c2) return 0

  const t1 = getStore().trainees.get(c1.traineeIds[0] || '')
  const t2 = getStore().trainees.get(c2.traineeIds[0] || '')

  if (!t1 || !t2) return 50

  let diff = 0
  for (const key of ['vocal', 'dance', 'acting', 'variety', 'visual', 'charisma'] as const) {
    diff += Math.abs((t1.attributes as any)[key] - (t2.attributes as any)[key])
  }
  const avgDiff = diff / 6
  return Math.max(20, Math.min(100, Math.round(100 - avgDiff * 0.5)))
}
