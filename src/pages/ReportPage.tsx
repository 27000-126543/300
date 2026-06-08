import { useState } from 'react'
import { api } from '../api'
import { GameState } from '../App'
import { WeeklyReport, ATTR_LABELS } from '../types'
import { RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Area, AreaChart } from 'recharts'

interface Props {
  gameState: GameState
}

export default function ReportPage({ gameState }: Props) {
  const [report, setReport] = useState<WeeklyReport | null>(null)
  const [loading, setLoading] = useState(false)

  const generateReport = async () => {
    if (!gameState.companyId) return
    setLoading(true)
    try {
      const r = await api.getReport(gameState.companyId)
      setReport(r)
    } catch (e: any) {
      alert(e.message)
    }
    setLoading(false)
  }

  const exportPDF = async () => {
    if (!report) return
    const { default: jsPDF } = await import('jspdf')
    const doc = new jsPDF()
    doc.setFontSize(20)
    doc.text('Weekly Agency Report', 20, 20)
    doc.setFontSize(12)
    doc.text(`Week: ${report.week}`, 20, 35)
    doc.text(`Total Revenue: ${report.totalRevenue.toLocaleString()}`, 20, 45)
    doc.text(`Total Expense: ${report.totalExpense.toLocaleString()}`, 20, 55)
    doc.text(`Net Profit: ${report.netProfit.toLocaleString()}`, 20, 65)
    doc.text('--- Top Performers ---', 20, 80)
    report.topPerformers.forEach((p, i) => {
      doc.text(`${i + 1}. ${p.name} - Rating: ${p.rating}`, 25, 90 + i * 10)
    })
    doc.text('--- Idol Attributes ---', 20, 130)
    report.idolRadarData.forEach((d, i) => {
      doc.text(`${d.attribute}: ${d.value}`, 25, 140 + i * 10)
    })
    doc.save(`report_week_${report.week}.pdf`)
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-slide-up">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">📈 周报中心</h1>
        <div className="flex gap-2">
          <button onClick={generateReport} className="btn-idol text-sm" disabled={loading}>
            {loading ? '生成中...' : '📊 生成本周报告'}
          </button>
          {report && (
            <button onClick={exportPDF} className="btn-secondary text-sm">
              📄 导出PDF
            </button>
          )}
        </div>
      </div>

      {!report ? (
        <div className="glass-panel p-16 text-center text-gray-500">
          <div className="text-4xl mb-4">📊</div>
          <div>点击"生成本周报告"查看详细数据</div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-4">
            <div className="glass-panel p-5 gradient-border">
              <div className="text-gray-400 text-sm">总收入</div>
              <div className="text-2xl font-bold text-green-400">¥{report.totalRevenue.toLocaleString()}</div>
            </div>
            <div className="glass-panel p-5 gradient-border">
              <div className="text-gray-400 text-sm">总支出</div>
              <div className="text-2xl font-bold text-red-400">¥{report.totalExpense.toLocaleString()}</div>
            </div>
            <div className="glass-panel p-5 gradient-border">
              <div className="text-gray-400 text-sm">净利润</div>
              <div className={`text-2xl font-bold ${report.netProfit >= 0 ? 'text-idol-gold' : 'text-red-400'}`}>
                ¥{report.netProfit.toLocaleString()}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div className="glass-panel p-5">
              <h3 className="font-bold text-white mb-4">🌟 偶像潜力雷达图</h3>
              <ResponsiveContainer width="100%" height={280}>
                <RadarChart data={report.idolRadarData}>
                  <PolarGrid stroke="rgba(255,255,255,0.1)" />
                  <PolarAngleAxis dataKey="attribute" tick={{ fill: '#999', fontSize: 12 }} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: '#666', fontSize: 10 }} />
                  <Radar name="属性" dataKey="value" stroke="#ff6b9d" fill="#ff6b9d" fillOpacity={0.3} strokeWidth={2} />
                </RadarChart>
              </ResponsiveContainer>
            </div>

            <div className="glass-panel p-5">
              <h3 className="font-bold text-white mb-4">📈 粉丝增长曲线</h3>
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={report.fansGrowth}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="date" tick={{ fill: '#999', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#999', fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{ background: '#16213e', border: '1px solid rgba(255,107,157,0.3)', borderRadius: 8 }}
                    labelStyle={{ color: '#999' }}
                  />
                  <Area type="monotone" dataKey="fans" stroke="#ff6b9d" fill="url(#fansGradient)" strokeWidth={2} />
                  <defs>
                    <linearGradient id="fansGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#ff6b9d" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#ff6b9d" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div className="glass-panel p-5">
              <h3 className="font-bold text-white mb-4">💰 收入走势</h3>
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={report.revenueTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="date" tick={{ fill: '#999', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#999', fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{ background: '#16213e', border: '1px solid rgba(77,157,255,0.3)', borderRadius: 8 }}
                    labelStyle={{ color: '#999' }}
                  />
                  <Line type="monotone" dataKey="revenue" stroke="#4d9dff" strokeWidth={2} dot={{ fill: '#4d9dff', r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="glass-panel p-5">
              <h3 className="font-bold text-white mb-4">🏆 明星练习生</h3>
              <div className="space-y-3">
                {report.topPerformers.map((p, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                      i === 0 ? 'bg-yellow-500/20 text-yellow-400' :
                      i === 1 ? 'bg-gray-400/20 text-gray-300' :
                      i === 2 ? 'bg-orange-500/20 text-orange-400' :
                      'bg-white/5 text-gray-500'
                    }`}>
                      {i + 1}
                    </div>
                    <div className="flex-1">
                      <div className="font-medium text-white text-sm">{p.name}</div>
                    </div>
                    <div className="text-idol-gold font-bold">{p.rating}</div>
                  </div>
                ))}
                {report.topPerformers.length === 0 && (
                  <div className="text-gray-500 text-sm text-center py-4">暂无数据</div>
                )}
              </div>
            </div>
          </div>

          {report.events.length > 0 && (
            <div className="glass-panel p-5">
              <h3 className="font-bold text-white mb-4">🎭 本周事件</h3>
              <div className="space-y-2">
                {report.events.map((e, i) => (
                  <div key={i} className={`text-sm p-3 rounded ${
                    e.type === 'viral' ? 'bg-yellow-500/10 border-l-2 border-yellow-500' :
                    e.type === 'scandal' ? 'bg-red-500/10 border-l-2 border-red-500' :
                    e.type === 'discovery' ? 'bg-green-500/10 border-l-2 border-green-500' :
                    'bg-blue-500/10 border-l-2 border-blue-500'
                  }`}>
                    <span className="font-bold">{e.title}</span>
                    <span className="text-gray-400 ml-2">{e.description}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
