import { TradeItem, WeeklyReport, Trainee } from '../src/types.js'
import { getStore, addTrade, getTrade, updateTrade, getCompany, updateCompany, getTraineesByCompany, getTrainee, addReport, addAnnouncement } from './store.js'
import { TALENT_KEYS, ATTR_LABELS } from '../src/types.js'

function rand(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

export function createTradeListing(
  type: 'contract' | 'copyright',
  sellerId: string,
  sellerCompanyId: string,
  traineeId: string | undefined,
  name: string,
  description: string,
): TradeItem {
  const recentPrices = getRecentPrices(traineeId || name)
  const avg = recentPrices.length > 0
    ? recentPrices.reduce((a, b) => a + b.price, 0) / recentPrices.length
    : rand(50000, 500000)

  const suggestedMin = Math.round(avg * 0.85)
  const suggestedMax = Math.round(avg * 1.15)

  const trade: TradeItem = {
    id: `trade_${Date.now()}_${rand(1000, 9999)}`,
    type,
    sellerId,
    sellerCompanyId,
    traineeId,
    name,
    description,
    suggestedMin,
    suggestedMax,
    currentPrice: Math.round(avg),
    priceHistory: recentPrices,
    status: 'listed',
    createdAt: Date.now(),
  }

  addTrade(trade)
  addAnnouncement(`📋 交易市场上架：${name}（${type === 'contract' ? '合约' : '版权'}）¥${trade.currentPrice.toLocaleString()}`)
  return trade
}

function getRecentPrices(key: string): { date: number; price: number }[] {
  const now = Date.now()
  const prices: { date: number; price: number }[] = []
  for (let i = 6; i >= 0; i--) {
    prices.push({
      date: now - i * 86400000,
      price: rand(80000, 400000),
    })
  }
  return prices
}

export function executeTrade(tradeId: string, buyerCompanyId: string): TradeItem | null {
  const trade = getTrade(tradeId)
  if (!trade || trade.status !== 'listed') return null

  const buyer = getCompany(buyerCompanyId)
  const seller = getCompany(trade.sellerCompanyId)
  if (!buyer || !seller) return null

  if (buyer.funds < trade.currentPrice) return null

  buyer.funds -= trade.currentPrice
  buyer.totalAssets = buyer.funds + buyer.concertRevenue
  updateCompany(buyerCompanyId, buyer)

  seller.funds += trade.currentPrice
  seller.totalAssets = seller.funds + seller.concertRevenue
  updateCompany(trade.sellerCompanyId, seller)

  if (trade.type === 'contract' && trade.traineeId) {
    const trainee = getTrainee(trade.traineeId)
    if (trainee) {
      const oldCompany = getCompany(trainee.companyId || '')
      if (oldCompany) {
        oldCompany.traineeIds = oldCompany.traineeIds.filter(id => id !== trainee.id)
        updateCompany(oldCompany.id, oldCompany)
      }
      trainee.companyId = buyerCompanyId
      buyer.traineeIds.push(trainee.id)
      updateCompany(buyerCompanyId, buyer)
    }
  }

  trade.status = 'sold'
  updateTrade(tradeId, trade)

  addAnnouncement(`💰 成交公告：${trade.name}以 ¥${trade.currentPrice.toLocaleString()} 成交！买家：${buyer.name}`)

  return trade
}

export function generateWeeklyReport(companyId: string): WeeklyReport | null {
  const company = getCompany(companyId)
  if (!company) return null

  const trainees = getTraineesByCompany(companyId)
  const now = Date.now()
  const dayMs = 86400000

  const idolRadarData = trainees.length > 0
    ? TALENT_KEYS.map(key => ({
        attribute: ATTR_LABELS[key],
        value: Math.round(trainees.reduce((sum, t) => sum + (t.attributes as any)[key], 0) / trainees.length),
      }))
    : TALENT_KEYS.map(key => ({ attribute: ATTR_LABELS[key], value: 0 }))

  const fansGrowth = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(now - (6 - i) * dayMs)
    return {
      date: `${date.getMonth() + 1}/${date.getDate()}`,
      fans: trainees.reduce((sum, t) => sum + Math.max(0, t.fans - rand(0, 1000)), 0),
    }
  })

  const revenueTrend = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(now - (6 - i) * dayMs)
    return {
      date: `${date.getMonth() + 1}/${date.getDate()}`,
      revenue: rand(5000, 50000),
    }
  })

  const totalRevenue = revenueTrend.reduce((sum, r) => sum + r.revenue, 0)
  const totalExpense = rand(20000, 100000)

  const topPerformers = trainees
    .sort((a, b) => b.overallRating - a.overallRating)
    .slice(0, 5)
    .map(t => ({ name: t.name, rating: t.overallRating }))

  const report: WeeklyReport = {
    companyId,
    week: Math.floor((now - company.createdAt) / (7 * dayMs)) + 1,
    idolRadarData,
    fansGrowth,
    revenueTrend,
    totalRevenue,
    totalExpense,
    netProfit: totalRevenue - totalExpense,
    topPerformers,
    events: getStore().events.filter(e => e.targetId === companyId || (trainees.some(t => t.id === e.targetId))).slice(-10),
  }

  addReport(companyId, report)
  return report
}
