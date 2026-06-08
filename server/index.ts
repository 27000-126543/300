import express from 'express'
import { createServer } from 'http'
import { Server } from 'socket.io'
import cors from 'cors'
import { v4 as uuidv4 } from 'uuid'
import { generateTrainee, applyTraining, restTrainee } from './game.js'
import {
  getStore, addCompany, getCompany, updateCompany,
  addTrainee, getTrainee, updateTrainee, getTraineesByCompany, getAvailableTrainees,
  addConcert, getConcert, updateConcert, getActiveConcerts,
  addPlayer, getPlayer, updatePlayer,
  addAnnouncement, getAnnouncements,
  getLeaderboard, advanceDay, setDailyConcertId,
  addPendingExpense, getPendingExpenses, approveExpense, rejectExpense,
  addPendingSigning, getPendingSignings, getPendingSigning,
} from './store.js'
import { createConcert, startConcert, processConcertTick, endConcert, addDanmaku, createJointConcert } from './concert.js'
import { triggerRandomEvent, applyEventEffects } from './events.js'
import { createTradeListing, executeTrade, generateWeeklyReport } from './trading.js'

const app = express()
app.use(cors())
app.use(express.json())

const httpServer = createServer(app)
const io = new Server(httpServer, {
  cors: { origin: '*' },
})

function rand(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function initGame() {
  for (let i = 0; i < 30; i++) {
    addTrainee(generateTrainee())
  }
}

app.post('/api/register', (req, res) => {
  const { name } = req.body
  if (!name) return res.status(400).json({ error: '名称不能为空' })
  const id = uuidv4()
  addPlayer({ id, name, companyId: null, role: 'ceo' })
  res.json({ id, name, companyId: null, role: 'ceo' })
})

app.post('/api/company', (req, res) => {
  const { playerId, companyName } = req.body
  const player = getPlayer(playerId)
  if (!player) return res.status(404).json({ error: '玩家不存在' })
  if (player.companyId) return res.status(400).json({ error: '已有公司' })

  const id = `corp_${Date.now()}_${rand(100, 999)}`
  const company = {
    id,
    name: companyName,
    ceoId: playerId,
    members: [{ userId: playerId, name: player.name, role: 'ceo' as const, joinedAt: Date.now() }],
    funds: 500000,
    totalAssets: 500000,
    traineeIds: [],
    concertRevenue: 0,
    createdAt: Date.now(),
    level: 1,
    reputation: 50,
  }
  addCompany(company)
  updatePlayer(playerId, { companyId: id, role: 'ceo' })
  addAnnouncement(`🏢 新公司「${companyName}」成立！`)
  res.json(company)
})

app.get('/api/company/:id', (req, res) => {
  const company = getCompany(req.params.id)
  if (!company) return res.status(404).json({ error: '公司不存在' })
  res.json(company)
})

app.get('/api/company/:id/public', (req, res) => {
  const company = getCompany(req.params.id)
  if (!company) return res.status(404).json({ error: '公司不存在' })

  const trainees = getTraineesByCompany(company.id).map(t => ({
    id: t.id,
    name: t.name,
    overallRating: t.overallRating,
    popularity: t.popularity,
    fans: t.fans,
    age: t.age,
    gender: t.gender,
    recommendedPath: t.recommendedPath,
    status: t.status,
    salary: t.salary,
  }))

  const members = company.members.map(m => ({
    name: m.name,
    role: m.role,
  }))

  const recentConcerts = Array.from(getStore().concerts.values())
    .filter(c => c.status === 'ended' && (c.hostCompanyId === company.id || c.jointCompanyIds.includes(company.id)))
    .sort((a, b) => b.endTime - a.endTime)
    .slice(0, 5)
    .map(c => ({ id: c.id, name: c.name, revenue: c.revenue, rating: c.rating }))

  res.json({
    id: company.id,
    name: company.name,
    level: company.level,
    reputation: company.reputation,
    totalAssets: company.totalAssets,
    concertRevenue: company.concertRevenue,
    members,
    trainees,
    recentConcerts,
  })
})

app.get('/api/trainee/:id/public', (req, res) => {
  const trainee = getTrainee(req.params.id)
  if (!trainee) return res.status(404).json({ error: '练习生不存在' })

  const company = trainee.companyId ? getCompany(trainee.companyId) : null

  const recentConcerts = Array.from(getStore().concerts.values())
    .filter(c => c.status === 'ended' && c.performerIds.includes(trainee.id))
    .sort((a, b) => b.endTime - a.endTime)
    .slice(0, 5)
    .map(c => ({ name: c.name, revenue: c.revenue, rating: c.rating }))

  res.json({
    id: trainee.id,
    name: trainee.name,
    age: trainee.age,
    gender: trainee.gender,
    overallRating: trainee.overallRating,
    popularity: trainee.popularity,
    fans: trainee.fans,
    recommendedPath: trainee.recommendedPath,
    companyId: trainee.companyId,
    companyName: company?.name || null,
    recentConcerts,
  })
})

app.post('/api/company/:id/members', (req, res) => {
  const { playerId, targetPlayerId, role } = req.body
  const company = getCompany(req.params.id)
  if (!company) return res.status(404).json({ error: '公司不存在' })

  const player = getPlayer(playerId)
  if (!player || player.companyId !== company.id || player.role !== 'ceo') {
    return res.status(403).json({ error: '只有CEO可以添加成员' })
  }

  const target = getPlayer(targetPlayerId)
  if (!target || target.companyId) return res.status(400).json({ error: '目标玩家不可用' })

  company.members.push({ userId: targetPlayerId, name: target.name, role, joinedAt: Date.now() })
  updateCompany(company.id, company)
  updatePlayer(targetPlayerId, { companyId: company.id, role })
  res.json(company)
})

app.post('/api/company/:id/invite', (req, res) => {
  const { inviterId, inviteeName, role } = req.body
  const company = getCompany(req.params.id)
  if (!company) return res.status(404).json({ error: '公司不存在' })

  const inviter = getPlayer(inviterId)
  if (!inviter || inviter.companyId !== company.id || inviter.role !== 'ceo') {
    return res.status(403).json({ error: '只有CEO可以邀请成员' })
  }

  const store = getStore()
  const invitee = Array.from(store.players.values()).find(p => p.name === inviteeName)
  if (!invitee) return res.status(404).json({ error: '未找到该玩家' })
  if (invitee.companyId) return res.status(400).json({ error: '该玩家已有公司' })

  if (!['agent', 'finance'].includes(role)) {
    return res.status(400).json({ error: '角色必须是经纪人或财务' })
  }

  company.members.push({ userId: invitee.id, name: invitee.name, role, joinedAt: Date.now() })
  updateCompany(company.id, company)
  updatePlayer(invitee.id, { companyId: company.id, role })
  io.emit('member-joined', { companyId: company.id, member: { userId: invitee.id, name: invitee.name, role } })
  res.json(company)
})

app.get('/api/trainees/available', (_req, res) => {
  res.json(getAvailableTrainees())
})

app.get('/api/trainees/company/:companyId', (req, res) => {
  res.json(getTraineesByCompany(req.params.companyId))
})

app.post('/api/trainees/recruit', (req, res) => {
  const { playerId, traineeId, companyId } = req.body
  const player = getPlayer(playerId)
  if (!player || player.companyId !== companyId || (player.role !== 'ceo' && player.role !== 'agent')) {
    return res.status(403).json({ error: '只有CEO或经纪人可以签约练习生' })
  }

  const trainee = getTrainee(traineeId)
  if (!trainee || trainee.companyId) return res.status(400).json({ error: '练习生不可签约' })

  const company = getCompany(companyId)
  if (!company) return res.status(404).json({ error: '公司不存在' })
  if (company.funds < trainee.salary * 6) return res.status(400).json({ error: '资金不足，需要至少6个月薪资' })

  if (player.role === 'agent') {
    const signing = {
      id: `sign_${Date.now()}_${rand(100, 999)}`,
      companyId,
      traineeId,
      traineeName: trainee.name,
      cost: trainee.salary * 6,
      requestedBy: playerId,
      requestedByName: player.name,
      requestedAt: Date.now(),
      status: 'pending' as const,
    }
    addPendingSigning(signing)
    io.emit('signing-submitted', signing)
    return res.json({ type: 'pending', signing, message: '签约申请已提交，等待CEO审批' })
  }

  company.funds -= trainee.salary * 6
  company.totalAssets -= trainee.salary * 6
  company.traineeIds.push(traineeId)
  trainee.companyId = companyId
  trainee.contractExpiry = Date.now() + 365 * 24 * 60 * 60 * 1000
  updateCompany(companyId, company)
  updateTrainee(traineeId, trainee)
  addAnnouncement(`✍️ ${trainee.name} 正式签约 ${company.name}！`)
  io.emit('trainee-recruited', trainee)
  tryEnsureDailyConcert()
  res.json({ type: 'direct', company, trainee })
})

app.post('/api/trainees/release', (req, res) => {
  const { playerId, traineeId, companyId } = req.body
  const player = getPlayer(playerId)
  if (!player || player.companyId !== companyId || player.role !== 'ceo') {
    return res.status(403).json({ error: '只有CEO可以解约' })
  }

  const trainee = getTrainee(traineeId)
  if (!trainee || trainee.companyId !== companyId) return res.status(400).json({ error: '无效操作' })

  const company = getCompany(companyId)!
  company.traineeIds = company.traineeIds.filter(id => id !== traineeId)
  const penalty = trainee.salary * 3
  company.funds -= penalty
  trainee.companyId = null
  trainee.contractExpiry = null
  updateCompany(companyId, company)
  updateTrainee(traineeId, trainee)
  io.emit('trainee-released', trainee)
  res.json({ company, trainee })
})

app.post('/api/trainees/train', (req, res) => {
  const { traineeId, focus, playerId, companyId } = req.body
  if (playerId && companyId) {
    const player = getPlayer(playerId)
    if (!player || player.companyId !== companyId || (player.role !== 'ceo' && player.role !== 'agent')) {
      return res.status(403).json({ error: '只有CEO或经纪人可以安排训练' })
    }
    const trainee = getTrainee(traineeId)
    if (!trainee || trainee.companyId !== companyId) {
      return res.status(400).json({ error: '练习生不属于该公司' })
    }
  }
  const trainee = getTrainee(traineeId)
  if (!trainee) return res.status(404).json({ error: '练习生不存在' })
  if (trainee.stamina < 10) return res.status(400).json({ error: '体力不足' })

  const updated = applyTraining(trainee, focus)
  updateTrainee(traineeId, updated)
  io.emit('trainee-updated', updated)
  res.json(updated)
})

app.post('/api/trainees/rest', (req, res) => {
  const { traineeId } = req.body
  const trainee = getTrainee(traineeId)
  if (!trainee) return res.status(404).json({ error: '练习生不存在' })

  const updated = restTrainee(trainee)
  updateTrainee(traineeId, updated)
  res.json(updated)
})

app.get('/api/company/:id/expenses/pending', (req, res) => {
  const expenses = getPendingExpenses(req.params.id)
  res.json(expenses)
})

app.post('/api/expenses/submit', (req, res) => {
  const { companyId, description, amount, requestedBy } = req.body
  const player = getPlayer(requestedBy)
  if (!player || player.companyId !== companyId || (player.role !== 'agent' && player.role !== 'ceo')) {
    return res.status(403).json({ error: '只有经纪人或CEO可以提交支出申请' })
  }

  const expense = {
    id: `exp_${Date.now()}_${rand(100, 999)}`,
    companyId,
    description,
    amount,
    requestedBy,
    requestedAt: Date.now(),
    status: 'pending' as const,
  }
  addPendingExpense(expense)
  io.emit('expense-submitted', expense)
  res.json(expense)
})

app.post('/api/expenses/:expenseId/approve', (req, res) => {
  const { playerId } = req.body
  const expense = getStore().pendingExpenses.find(e => e.id === req.params.expenseId)
  if (!expense) return res.status(404).json({ error: '支出申请不存在' })
  if (expense.status !== 'pending') return res.status(400).json({ error: '该申请已处理' })

  const player = getPlayer(playerId)
  if (!player || player.companyId !== expense.companyId || player.role !== 'finance') {
    return res.status(403).json({ error: '只有财务可以审批支出' })
  }

  const company = getCompany(expense.companyId)
  if (!company) return res.status(404).json({ error: '公司不存在' })
  if (company.funds < expense.amount) return res.status(400).json({ error: '公司资金不足' })

  const approved = approveExpense(expense.id)
  io.emit('expense-approved', approved)
  res.json({ expense: approved, company: getCompany(expense.companyId) })
})

app.post('/api/expenses/:expenseId/reject', (req, res) => {
  const { playerId } = req.body
  const expense = getStore().pendingExpenses.find(e => e.id === req.params.expenseId)
  if (!expense) return res.status(404).json({ error: '支出申请不存在' })
  if (expense.status !== 'pending') return res.status(400).json({ error: '该申请已处理' })

  const player = getPlayer(playerId)
  if (!player || player.companyId !== expense.companyId || player.role !== 'finance') {
    return res.status(403).json({ error: '只有财务可以审批支出' })
  }

  const rejected = rejectExpense(expense.id)
  io.emit('expense-rejected', rejected)
  res.json({ expense: rejected })
})

app.get('/api/company/:id/signings/pending', (req, res) => {
  const signings = getPendingSignings(req.params.id)
  res.json(signings)
})

app.post('/api/signings/:signingId/approve', (req, res) => {
  const { playerId } = req.body
  const signing = getPendingSigning(req.params.signingId)
  if (!signing) return res.status(404).json({ error: '签约申请不存在' })
  if (signing.status !== 'pending') return res.status(400).json({ error: '该申请已处理' })

  const player = getPlayer(playerId)
  if (!player || player.companyId !== signing.companyId || player.role !== 'ceo') {
    return res.status(403).json({ error: '只有CEO可以审批签约申请' })
  }

  const trainee = getTrainee(signing.traineeId)
  if (!trainee || trainee.companyId) {
    signing.status = 'rejected'
    return res.status(400).json({ error: '练习生已被签约' })
  }

  const company = getCompany(signing.companyId)
  if (!company) return res.status(404).json({ error: '公司不存在' })
  if (company.funds < signing.cost) return res.status(400).json({ error: '公司资金不足' })

  signing.status = 'approved'
  company.funds -= signing.cost
  company.totalAssets -= signing.cost
  company.traineeIds.push(trainee.id)
  trainee.companyId = company.id
  trainee.contractExpiry = Date.now() + 365 * 24 * 60 * 60 * 1000
  updateCompany(company.id, company)
  updateTrainee(trainee.id, trainee)
  addAnnouncement(`✍️ ${trainee.name} 正式签约 ${company.name}！`)
  io.emit('signing-approved', { signing, company, trainee })
  io.emit('trainee-recruited', trainee)
  tryEnsureDailyConcert()
  res.json({ signing, company, trainee })
})

app.post('/api/signings/:signingId/reject', (req, res) => {
  const { playerId } = req.body
  const signing = getPendingSigning(req.params.signingId)
  if (!signing) return res.status(404).json({ error: '签约申请不存在' })
  if (signing.status !== 'pending') return res.status(400).json({ error: '该申请已处理' })

  const player = getPlayer(playerId)
  if (!player || player.companyId !== signing.companyId || player.role !== 'ceo') {
    return res.status(403).json({ error: '只有CEO可以审批签约申请' })
  }

  signing.status = 'rejected'
  io.emit('signing-rejected', signing)
  res.json({ signing })
})

app.post('/api/concerts/create', (req, res) => {
  const { companyId, performerIds } = req.body
  const concert = createConcert(companyId, [], performerIds)
  res.json(concert)
})

app.post('/api/concerts/joint', (req, res) => {
  const { hostCompanyId, partnerCompanyId, performerIds } = req.body
  const concert = createJointConcert(hostCompanyId, partnerCompanyId, performerIds)
  if (!concert) return res.status(400).json({ error: '无法创建联名演唱会' })
  res.json(concert)
})

app.post('/api/concerts/:id/start', (req, res) => {
  const concert = startConcert(req.params.id)
  if (!concert) return res.status(404).json({ error: '演唱会不存在' })
  io.emit('concert-started', concert)
  res.json(concert)
})

app.post('/api/concerts/:id/end', (req, res) => {
  const concert = endConcert(req.params.id)
  if (!concert) return res.status(404).json({ error: '演唱会不存在' })
  io.emit('concert-ended', concert)
  res.json(concert)
})

app.get('/api/concerts/active', (_req, res) => {
  res.json(getActiveConcerts())
})

app.get('/api/concerts/daily', (_req, res) => {
  const store = getStore()
  const concert = store.dailyConcertId ? getConcert(store.dailyConcertId) : null
  res.json(concert)
})

app.get('/api/concerts/:id', (req, res) => {
  const concert = getConcert(req.params.id)
  if (!concert) return res.status(404).json({ error: '演唱会不存在' })
  res.json(concert)
})

app.get('/api/trades', (_req, res) => {
  const trades = getStore().trades
  res.json(Array.from(trades.values()).filter(t => t.status === 'listed'))
})

app.post('/api/trades/list', (req, res) => {
  const { sellerId, sellerCompanyId, type, traineeId, name, description } = req.body
  const trade = createTradeListing(type, sellerId, sellerCompanyId, traineeId, name, description)
  io.emit('trade-listed', trade)
  res.json(trade)
})

app.post('/api/trades/:id/buy', (req, res) => {
  const { buyerCompanyId } = req.body
  const trade = executeTrade(req.params.id, buyerCompanyId)
  if (!trade) return res.status(400).json({ error: '交易失败' })
  io.emit('trade-sold', trade)
  res.json(trade)
})

app.get('/api/leaderboard/:type', (req, res) => {
  const type = req.params.type as 'assets' | 'popularity' | 'concert'
  res.json(getLeaderboard(type))
})

app.get('/api/reports/:companyId', (req, res) => {
  const report = generateWeeklyReport(req.params.companyId)
  if (!report) return res.status(404).json({ error: '公司不存在' })
  res.json(report)
})

app.get('/api/announcements', (_req, res) => {
  res.json(getAnnouncements())
})

app.get('/api/events', (_req, res) => {
  res.json(getStore().events.slice(-20))
})

app.post('/api/events/trigger', (req, res) => {
  const { targetId, targetType } = req.body
  const event = triggerRandomEvent(targetId, targetType)
  if (event) {
    applyEventEffects(event)
    io.emit('random-event', event)
  }
  res.json(event)
})

io.on('connection', (socket) => {
  console.log(`客户端连接: ${socket.id}`)

  socket.on('join-concert', (concertId: string) => {
    socket.join(`concert_${concertId}`)
  })

  socket.on('leave-concert', (concertId: string) => {
    socket.leave(`concert_${concertId}`)
  })

  socket.on('danmaku', (data: { concertId: string; userId: string; userName: string; content: string }) => {
    const danmaku = {
      id: `dm_${Date.now()}_${rand(1000, 9999)}`,
      userId: data.userId,
      userName: data.userName,
      content: data.content,
      timestamp: Date.now(),
      color: ['#ff6b9d', '#c44dff', '#4d9dff', '#ffd700', '#ff4444', '#44ff44'][rand(0, 5)],
    }
    const concert = addDanmaku(data.concertId, danmaku)
    if (concert) {
      io.to(`concert_${data.concertId}`).emit('danmaku', danmaku)
    }
  })

  socket.on('support', (data: { concertId: string; amount: number }) => {
    const concert = getConcert(data.concertId)
    if (concert && concert.status === 'live') {
      concert.supportValue += data.amount
      concert.revenue += data.amount * 10
      if (concert.performerIds.length > 0 && concert.performerStats) {
        const totalRating = concert.performerIds
          .map(id => getTrainee(id))
          .filter(Boolean)
          .reduce((sum, t) => sum + (t?.overallRating || 0), 0) || 1
        for (const pid of concert.performerIds) {
          const trainee = getTrainee(pid)
          if (trainee && concert.performerStats[pid]) {
            const ratio = trainee.overallRating / totalRating
            concert.performerStats[pid].supportContributed += Math.round(data.amount * ratio)
            concert.performerStats[pid].revenueContributed += Math.round(data.amount * 10 * ratio)
          }
        }
      }
      updateConcert(data.concertId, concert)
      io.to(`concert_${data.concertId}`).emit('support-update', {
        supportValue: concert.supportValue,
        revenue: concert.revenue,
        performerStats: concert.performerStats,
      })
    }
  })

  socket.on('join-company-room', (companyId: string) => {
    socket.join(`company_${companyId}`)
  })

  socket.on('schedule-activity', (data: { traineeId: string; activity: string; companyId: string }) => {
    const trainee = getTrainee(data.traineeId)
    if (trainee) {
      io.to(`company_${data.companyId}`).emit('activity-scheduled', {
        traineeId: data.traineeId,
        activity: data.activity,
        timestamp: Date.now(),
      })
    }
  })

  socket.on('disconnect', () => {
    console.log(`客户端断开: ${socket.id}`)
  })
})

const TICK_INTERVAL = 5000
setInterval(() => {
  const activeConcerts = getActiveConcerts()
  for (const concert of activeConcerts) {
    const result = processConcertTick(concert.id)
    if (result) {
      io.to(`concert_${concert.id}`).emit('concert-tick', {
        concertId: concert.id,
        fansCount: result.concert.fansCount,
        supportValue: result.concert.supportValue,
        revenue: result.concert.revenue,
        performerStats: result.concert.performerStats,
      })
      io.emit('concert-tick-global', {
        concertId: concert.id,
        fansCount: result.concert.fansCount,
        supportValue: result.concert.supportValue,
        revenue: result.concert.revenue,
        performerStats: result.concert.performerStats,
      })
      if (result.event) {
        io.emit('random-event', result.event)
      }
    }
  }
}, TICK_INTERVAL)

setInterval(() => {
  const companies = Array.from(getStore().companies.values())
  if (companies.length > 0) {
    const company = companies[rand(0, companies.length - 1)]
    const trainees = getTraineesByCompany(company.id)
    if (trainees.length > 0) {
      const trainee = trainees[rand(0, trainees.length - 1)]
      const event = triggerRandomEvent(trainee.id, 'trainee')
      if (event) {
        applyEventEffects(event)
        io.emit('random-event', event)
      }
    }
  }
}, 30000)

const PORT = 3001
initGame()

function createDailyConcert() {
  const store = getStore()
  const allTrainees = Array.from(store.trainees.values())
  const availableTrainees = allTrainees.filter(t => t.companyId)
  if (availableTrainees.length === 0) return null

  const performerIds = availableTrainees.slice(0, Math.min(6, availableTrainees.length)).map(t => t.id)
  const concert = createConcert('daily', [], performerIds)
  concert.name = '全服演唱会'
  updateConcert(concert.id, concert)

  setDailyConcertId(concert.id)
  addAnnouncement('🌟 全服演唱会已创建！即将开始！')
  io.emit('daily-concert-created', concert)

  const started = startConcert(concert.id)
  if (started) {
    io.emit('concert-started', started)
  }

  return concert
}

function ensureDailyConcert() {
  const store = getStore()
  if (store.dailyConcertId) {
    const existing = getConcert(store.dailyConcertId)
    if (existing) {
      if (existing.status === 'preparing') {
        startConcert(existing.id)
        io.emit('concert-started', existing)
      }
      return
    }
  }
  createDailyConcert()
}

function tryEnsureDailyConcert() {
  const store = getStore()
  const allTrainees = Array.from(store.trainees.values())
  const availableTrainees = allTrainees.filter(t => t.companyId)
  if (availableTrainees.length === 0) return

  if (store.dailyConcertId) {
    const existing = getConcert(store.dailyConcertId)
    if (existing && existing.status !== 'ended') return
  }

  createDailyConcert()
}

ensureDailyConcert()
setInterval(ensureDailyConcert, 24 * 60 * 60 * 1000)

httpServer.listen(PORT, () => {
  console.log(`🎮 服务器运行在 http://localhost:${PORT}`)
})
