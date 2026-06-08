import { RandomEvent, Trainee, EventEffect } from '../src/types.js'
import { getStore, addEvent } from './store.js'

function rand(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

const VIRAL_EVENTS = [
  { title: '短视频爆红', description: '练习生的短视频在社交平台疯狂传播，一夜之间涨粉百万！', fansMin: 50000, fansMax: 500000, popularityMin: 20, popularityMax: 50 },
  { title: '综艺节目出圈', description: '练习生在综艺中的精彩表现引发全网讨论！', fansMin: 30000, fansMax: 300000, popularityMin: 15, popularityMax: 40 },
  { title: '神级舞台直拍', description: '一段舞台直拍视频被大量转发，引发追星热潮！', fansMin: 40000, fansMax: 400000, popularityMin: 18, popularityMax: 45 },
  { title: '媒体争相报道', description: '多家主流媒体同时报道，练习生成为热点话题！', fansMin: 20000, fansMax: 200000, popularityMin: 10, popularityMax: 35 },
]

const SCANDAL_EVENTS = [
  { title: '负面新闻曝光', description: '练习生被曝出负面新闻，粉丝大量流失！', fansMin: -200000, fansMax: -20000, popularityMin: -30, popularityMax: -10 },
  { title: '不当言论风波', description: '练习生的不当言论引发网友抵制！', fansMin: -150000, fansMax: -10000, popularityMin: -25, popularityMax: -8 },
  { title: '合约纠纷曝光', description: '合约纠纷被媒体放大，影响公众形象！', fansMin: -100000, fansMax: -5000, popularityMin: -20, popularityMax: -5 },
  { title: '私生活争议', description: '私生活争议引发粉丝脱粉潮！', fansMin: -300000, fansMax: -30000, popularityMin: -35, popularityMax: -15 },
]

const DISCOVERY_EVENTS = [
  { title: '星探发掘新星', description: '一位极具潜力的新人被星探发现！', attributeBonus: 10 },
  { title: '天赋觉醒', description: '练习生突然展现出惊人的天赋！', attributeBonus: 15 },
]

const OPPORTUNITY_EVENTS = [
  { title: '品牌代言邀约', description: '知名品牌发出代言邀约，带来可观收入！', revenueMin: 50000, revenueMax: 500000 },
  { title: '海外演出机会', description: '获得海外演出机会，国际知名度提升！', popularityMin: 10, popularityMax: 25 },
]

export function triggerRandomEvent(targetId: string, targetType: 'trainee' | 'company'): RandomEvent | null {
  const roll = Math.random()
  let eventType: RandomEvent['type']
  let title: string
  let description: string
  let effects: EventEffect[] = []

  if (roll < 0.25) {
    eventType = 'viral'
    const template = VIRAL_EVENTS[rand(0, VIRAL_EVENTS.length - 1)]
    title = template.title
    description = template.description
    effects.push({ attribute: 'fans', value: rand(template.fansMin, template.fansMax) })
    effects.push({ attribute: 'popularity', value: rand(template.popularityMin, template.popularityMax) })
  } else if (roll < 0.45) {
    eventType = 'scandal'
    const template = SCANDAL_EVENTS[rand(0, SCANDAL_EVENTS.length - 1)]
    title = template.title
    description = template.description
    effects.push({ attribute: 'fans', value: rand(template.fansMin, template.fansMax) })
    effects.push({ attribute: 'popularity', value: rand(template.popularityMin, template.popularityMax) })
  } else if (roll < 0.7) {
    eventType = 'discovery'
    const template = DISCOVERY_EVENTS[rand(0, DISCOVERY_EVENTS.length - 1)]
    title = template.title
    description = template.description
    effects.push({ attribute: 'all_attrs', value: template.attributeBonus })
  } else {
    eventType = 'opportunity'
    const template = OPPORTUNITY_EVENTS[rand(0, OPPORTUNITY_EVENTS.length - 1)]
    title = template.title
    description = template.description
    if (template.revenueMin) {
      effects.push({ attribute: 'funds', value: rand(template.revenueMin, template.revenueMax) })
    }
    if (template.popularityMin) {
      effects.push({ attribute: 'popularity', value: rand(template.popularityMin, template.popularityMax) })
    }
  }

  const event: RandomEvent = {
    id: `evt_${Date.now()}_${rand(1000, 9999)}`,
    type: eventType,
    title,
    description,
    targetId,
    targetType,
    effects,
    timestamp: Date.now(),
    resolved: false,
  }

  addEvent(event)
  return event
}

export function applyEventEffects(event: RandomEvent): void {
  if (event.targetType === 'trainee') {
    const trainee = getStore().trainees.get(event.targetId)
    if (!trainee) return

    for (const effect of event.effects) {
      if (effect.attribute === 'fans') {
        trainee.fans = Math.max(0, trainee.fans + Math.round(effect.value))
      } else if (effect.attribute === 'popularity') {
        trainee.popularity = Math.max(0, trainee.popularity + Math.round(effect.value))
      } else if (effect.attribute === 'all_attrs') {
        for (const key of ['vocal', 'dance', 'acting', 'variety', 'visual', 'charisma'] as const) {
          ;(trainee.attributes as any)[key] = Math.min(100, (trainee.attributes as any)[key] + effect.value)
        }
        trainee.overallRating = Math.round(
          trainee.attributes.vocal * 0.18 + trainee.attributes.dance * 0.18 +
          trainee.attributes.acting * 0.15 + trainee.attributes.variety * 0.12 +
          trainee.attributes.visual * 0.12 + trainee.attributes.charisma * 0.12 +
          trainee.attributes.stamina * 0.05 + trainee.attributes.expression * 0.08
        )
      }
    }
  } else if (event.targetType === 'company') {
    const company = getStore().companies.get(event.targetId)
    if (!company) return
    for (const effect of event.effects) {
      if (effect.attribute === 'funds') {
        company.funds += Math.round(effect.value)
        company.totalAssets = company.funds + company.concertRevenue
      }
    }
  }

  event.resolved = true
}

export function maybeTriggerEvent(): RandomEvent | null {
  if (Math.random() > 0.15) return null
  const trainees = Array.from(getStore().trainees.values()).filter(t => t.companyId)
  if (trainees.length === 0) return null
  const target = trainees[rand(0, trainees.length - 1)]
  return triggerRandomEvent(target.id, 'trainee')
}
