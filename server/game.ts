import { Trainee, TalentProfile, Attributes, TrainingPath, TALENT_KEYS } from '../src/types.js'

const SURNAMES = ['星','月','花','雪','风','云','雨','光','影','梦','虹','焰','冰','露','霞','岚','晶','琳','瑶','琪']
const GIVEN_NAMES = ['奈','樱','蕾','琳','薇','萱','蕊','璇','璃','玥','悠','葵','怜','琴','诗','舞','歌','织','绘','奏','凛','雏','纱','雫','音','铃','萤','莉','雅','娜']

function rand(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function randFloat(min: number, max: number) {
  return Math.random() * (max - min) + min
}

function generateTalent(): TalentProfile {
  const talent: any = {}
  let total = 0
  for (const key of TALENT_KEYS) {
    talent[key] = rand(20, 95)
    total += talent[key]
  }
  const avg = total / TALENT_KEYS.length
  if (avg > 65) {
    const reduce = rand(3, 8)
    const keys = TALENT_KEYS.filter(k => talent[k] > 50)
    for (let i = 0; i < reduce && keys.length > 0; i++) {
      const k = keys[rand(0, keys.length - 1)]
      talent[k] = Math.max(20, talent[k] - rand(5, 15))
    }
  }
  return talent as TalentProfile
}

function generateAttributes(talent: TalentProfile): Attributes {
  const attrs: any = {}
  for (const key of TALENT_KEYS) {
    attrs[key] = Math.max(10, talent[key] + rand(-15, 5))
  }
  attrs.stamina = rand(60, 100)
  attrs.expression = rand(30, 80)
  return attrs as Attributes
}

function calculatePotential(talent: TalentProfile): number {
  let total = 0
  let max = 0
  for (const key of TALENT_KEYS) {
    total += talent[key]
    if (talent[key] > max) max = talent[key]
  }
  const avg = total / TALENT_KEYS.length
  const maxBonus = max > 85 ? 15 : max > 75 ? 10 : max > 65 ? 5 : 0
  const balanceBonus = (() => {
    const values = TALENT_KEYS.map(k => talent[k])
    const std = Math.sqrt(values.reduce((s, v) => s + Math.pow(v - avg, 2), 0) / values.length)
    return std < 10 ? 10 : std < 15 ? 5 : 0
  })()
  return Math.min(100, Math.round(avg * 0.6 + maxBonus + balanceBonus))
}

function recommendPath(talent: TalentProfile): TrainingPath {
  const maxKey = TALENT_KEYS.reduce((a, b) => talent[a] > talent[b] ? a : b)
  const values = TALENT_KEYS.map(k => talent[k])
  const avg = values.reduce((a, b) => a + b, 0) / values.length
  const std = Math.sqrt(values.reduce((s, v) => s + Math.pow(v - avg, 2), 0) / values.length)
  if (std < 10 && avg > 55) return 'allround'
  const pathMap: Record<string, TrainingPath> = {
    vocal: 'vocal',
    dance: 'dance',
    acting: 'acting',
    variety: 'variety',
    visual: 'vocal',
    charisma: 'variety',
  }
  return pathMap[maxKey] || 'allround'
}

function calculateOverall(attrs: Attributes): number {
  const weights: Record<string, number> = {
    vocal: 0.18, dance: 0.18, acting: 0.15, variety: 0.12,
    visual: 0.12, charisma: 0.12, stamina: 0.05, expression: 0.08,
  }
  let total = 0
  for (const key of Object.keys(weights)) {
    total += (attrs as any)[key] * weights[key]
  }
  return Math.round(total)
}

export function generateTrainee(id?: string): Trainee {
  const talent = generateTalent()
  const attributes = generateAttributes(talent)
  const gender = Math.random() > 0.4 ? 'female' : 'male'
  const name = SURNAMES[rand(0, SURNAMES.length - 1)] + GIVEN_NAMES[rand(0, GIVEN_NAMES.length - 1)] + (Math.random() > 0.5 ? GIVEN_NAMES[rand(0, GIVEN_NAMES.length - 1)] : '')

  return {
    id: id || `t_${Date.now()}_${rand(1000, 9999)}`,
    name,
    age: rand(16, 24),
    gender,
    avatar: `https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=anime%20${gender}%20idol%20portrait%20colorful%20digital%20art&image_size=square`,
    talent,
    attributes,
    stamina: rand(70, 100),
    mood: rand(60, 100),
    fans: rand(100, 5000),
    popularity: rand(1, 30),
    overallRating: calculateOverall(attributes),
    potentialScore: calculatePotential(talent),
    recommendedPath: recommendPath(talent),
    trainingHistory: [],
    companyId: null,
    contractExpiry: null,
    salary: rand(5000, 50000),
    status: 'available',
  }
}

export function applyTraining(trainee: Trainee, focus: TrainingPath): Trainee {
  if (trainee.stamina < 10) return trainee
  const staminaCost = rand(15, 30)
  const updated = { ...trainee, attributes: { ...trainee.attributes } }

  updated.stamina = Math.max(0, updated.stamina - staminaCost)
  updated.mood = Math.max(0, updated.mood - rand(3, 8))

  const gains: Partial<Attributes> = {}

  if (focus === 'allround') {
    for (const key of TALENT_KEYS) {
      const gain = randFloat(0.5, 2.0)
      ;(updated.attributes as any)[key] = Math.min(100, (updated.attributes as any)[key] + gain)
      ;(gains as any)[key] = gain
    }
  } else {
    const primaryGain = randFloat(2, 5)
    ;(updated.attributes as any)[focus] = Math.min(100, (updated.attributes as any)[focus] + primaryGain)
    ;(gains as any)[focus] = primaryGain
    const secondary = TALENT_KEYS.filter(k => k !== focus)
    for (const key of secondary.slice(0, 2)) {
      const gain = randFloat(0.3, 1.2)
      ;(updated.attributes as any)[key] = Math.min(100, (updated.attributes as any)[key] + gain)
      ;(gains as any)[key] = gain
    }
  }

  const moodBonus = updated.mood > 70 ? 1.1 : updated.mood < 30 ? 0.8 : 1.0
  for (const key of TALENT_KEYS) {
    if ((gains as any)[key]) {
      ;(updated.attributes as any)[key] = Math.min(100, (updated.attributes as any)[key] * moodBonus)
    }
  }

  updated.overallRating = calculateOverall(updated.attributes)
  updated.trainingHistory = [...updated.trainingHistory, {
    type: focus,
    date: Date.now(),
    staminaCost,
    attributeGains: gains,
  }]

  return updated
}

export function restTrainee(trainee: Trainee): Trainee {
  return {
    ...trainee,
    stamina: Math.min(100, trainee.stamina + rand(20, 40)),
    mood: Math.min(100, trainee.mood + rand(10, 25)),
    status: 'resting',
  }
}

export function calculateOverallRating(attrs: Attributes): number {
  return calculateOverall(attrs)
}
