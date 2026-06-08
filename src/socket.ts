import { io, Socket } from 'socket.io-client'

let socket: Socket | null = null

export function getSocket(): Socket {
  if (!socket) {
    socket = io({ transports: ['websocket', 'polling'] })
    socket.on('connect', () => {
      console.log('WebSocket 已连接')
    })
    socket.on('disconnect', () => {
      console.log('WebSocket 已断开')
    })
  }
  return socket
}

export function onConcertTick(callback: (data: any) => void) {
  getSocket().on('concert-tick', callback)
}

export function onDanmaku(callback: (data: any) => void) {
  getSocket().on('danmaku', callback)
}

export function onRandomEvent(callback: (data: any) => void) {
  getSocket().on('random-event', callback)
}

export function onTradeUpdate(callback: (data: any) => void) {
  getSocket().on('trade-listed', callback)
  getSocket().on('trade-sold', callback)
}

export function onConcertTickGlobal(callback: (data: any) => void) {
  getSocket().on('concert-tick-global', callback)
}

export function onSupportUpdate(callback: (data: any) => void) {
  getSocket().on('support-update', callback)
}

export function onConcertEvent(callback: (data: any) => void) {
  getSocket().on('concert-started', callback)
  getSocket().on('concert-ended', callback)
}

export function joinConcert(concertId: string) {
  getSocket().emit('join-concert', concertId)
}

export function leaveConcert(concertId: string) {
  getSocket().emit('leave-concert', concertId)
}

export function sendDanmaku(concertId: string, userId: string, userName: string, content: string) {
  getSocket().emit('danmaku', { concertId, userId, userName, content })
}

export function sendSupport(concertId: string, amount: number) {
  getSocket().emit('support', { concertId, amount })
}

export function joinCompanyRoom(companyId: string) {
  getSocket().emit('join-company-room', companyId)
}

export function scheduleActivity(traineeId: string, activity: string, companyId: string) {
  getSocket().emit('schedule-activity', { traineeId, activity, companyId })
}

export function removeAllListeners() {
  if (socket) {
    socket.removeAllListeners()
  }
}
