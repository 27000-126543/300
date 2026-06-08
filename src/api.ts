const API_BASE = '/api'

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }))
    throw new Error(err.error || '请求失败')
  }
  return res.json()
}

export const api = {
  register: (name: string) => request<any>('/register', { method: 'POST', body: JSON.stringify({ name }) }),
  createCompany: (playerId: string, companyName: string) =>
    request<any>('/company', { method: 'POST', body: JSON.stringify({ playerId, companyName }) }),
  getCompany: (id: string) => request<any>(`/company/${id}`),
  addMember: (companyId: string, playerId: string, targetPlayerId: string, role: string) =>
    request<any>(`/company/${companyId}/members`, { method: 'POST', body: JSON.stringify({ playerId, targetPlayerId, role }) }),
  getAvailableTrainees: () => request<any>('/trainees/available'),
  getCompanyTrainees: (companyId: string) => request<any>(`/trainees/company/${companyId}`),
  recruitTrainee: (playerId: string, traineeId: string, companyId: string) =>
    request<any>('/trainees/recruit', { method: 'POST', body: JSON.stringify({ playerId, traineeId, companyId }) }),
  releaseTrainee: (playerId: string, traineeId: string, companyId: string) =>
    request<any>('/trainees/release', { method: 'POST', body: JSON.stringify({ playerId, traineeId, companyId }) }),
  trainTrainee: (traineeId: string, focus: string) =>
    request<any>('/trainees/train', { method: 'POST', body: JSON.stringify({ traineeId, focus }) }),
  restTrainee: (traineeId: string) =>
    request<any>('/trainees/rest', { method: 'POST', body: JSON.stringify({ traineeId }) }),
  createConcert: (companyId: string, performerIds: string[]) =>
    request<any>('/concerts/create', { method: 'POST', body: JSON.stringify({ companyId, performerIds }) }),
  createJointConcert: (hostCompanyId: string, partnerCompanyId: string, performerIds: string[]) =>
    request<any>('/concerts/joint', { method: 'POST', body: JSON.stringify({ hostCompanyId, partnerCompanyId, performerIds }) }),
  startConcert: (id: string) => request<any>(`/concerts/${id}/start`, { method: 'POST' }),
  endConcert: (id: string) => request<any>(`/concerts/${id}/end`, { method: 'POST' }),
  getActiveConcerts: () => request<any>('/concerts/active'),
  getTrades: () => request<any>('/trades'),
  listTrade: (sellerId: string, sellerCompanyId: string, type: string, traineeId: string | undefined, name: string, description: string) =>
    request<any>('/trades/list', { method: 'POST', body: JSON.stringify({ sellerId, sellerCompanyId, type, traineeId, name, description }) }),
  buyTrade: (id: string, buyerCompanyId: string) =>
    request<any>(`/trades/${id}/buy`, { method: 'POST', body: JSON.stringify({ buyerCompanyId }) }),
  getLeaderboard: (type: string) => request<any>(`/leaderboard/${type}`),
  getReport: (companyId: string) => request<any>(`/reports/${companyId}`),
  getAnnouncements: () => request<any>('/announcements'),
  getEvents: () => request<any>('/events'),
  triggerEvent: (targetId: string, targetType: string) =>
    request<any>('/events/trigger', { method: 'POST', body: JSON.stringify({ targetId, targetType }) }),
}
