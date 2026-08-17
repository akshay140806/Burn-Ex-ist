import React, { useState, useEffect } from 'react'
import { useSessionHistory, useSessionDetail } from '../lib/queryClient'

// ── Mobile detection hook ─────────────────────────────────
function useIsMobile() {
  const [isMobile, setIsMobile] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 768px)')
    setIsMobile(mq.matches)
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])
  return isMobile
}

// ── SessionDetailDrawer ───────────────────────────────────
interface SessionDetailDrawerProps { sessionId: string | null; onClose: () => void }

export const SessionDetailDrawer: React.FC<SessionDetailDrawerProps> = ({ sessionId, onClose }) => {
  const { data: session, isLoading, error } = useSessionDetail(sessionId)

  const formatDuration = (totalSeconds: number | null): string => {
    if (totalSeconds == null) return '--:--'
    const h = Math.floor(totalSeconds / 3600)
    const m = Math.floor((totalSeconds % 3600) / 60)
    const s = totalSeconds % 60
    if (h > 0) return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
  }

  const formatDateTime = (isoString: string): string => {
    try {
      return new Date(isoString).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
    } catch { return '--' }
  }

  const getScoreColorClass = (score: number | null): string => {
    if (score == null) return 'text-[#94a3b8]'
    if (score >= 80) return 'text-[#06d6a0] font-bold'
    if (score >= 50) return 'text-amber-400 font-bold'
    return 'text-rose-400 font-bold'
  }

  const drawTrendLine = (trend: number[]): string => {
    if (trend.length < 2) return ''
    const width = 400, height = 80, padding = 10
    return trend.map((score, idx) => {
      const x = padding + (idx / (trend.length - 1)) * (width - padding * 2)
      const y = padding + (height - padding * 2) - (score / 100) * (height - padding * 2)
      return `${x},${y}`
    }).join(' ')
  }

  const maxCaloriesRaw = session?.calorie_segments && session.calorie_segments.length > 0
    ? Math.max(...session.calorie_segments.map(seg => seg.calories ?? 0)) : 1
  const maxCalories = maxCaloriesRaw <= 0 ? 1 : maxCaloriesRaw

  return (
    <>
      {sessionId && (
        <div onClick={onClose} className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40 animate-fade-slide-up" style={{ animationDuration: '0.2s' }} />
      )}

      <div className={`fixed top-0 right-0 h-full w-full max-w-lg bg-[#0a0e1a] border-l border-[#1e293b] shadow-[0_0_60px_rgba(0,0,0,0.8)] z-50 transform transition-transform duration-300 ease-out overflow-y-auto flex flex-col ${sessionId ? 'translate-x-0' : 'translate-x-full'}`}>
        <div className="p-6 border-b border-[#1e293b] flex justify-between items-center sticky top-0 bg-[#0a0e1a]/90 backdrop-blur-md z-10">
          <div>
            <span className="text-[9px] font-mono font-bold tracking-widest text-[#94a3b8] uppercase">Workout Logs</span>
            <h3 className="text-lg font-black text-[#e8ecf1] uppercase mt-0.5 tracking-tight">Session Details</h3>
          </div>
          <button onClick={onClose} className="w-9 h-9 bg-[#111827] border border-[#1e293b] hover:bg-[#1e293b] text-[#94a3b8] hover:text-[#e8ecf1] rounded-xl flex items-center justify-center transition-all duration-300 hover:scale-110 active:scale-95">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {isLoading ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8">
            <div className="w-8 h-8 border-2 border-[#06d6a0] border-t-transparent rounded-full animate-spin mb-4" />
            <span className="text-[#94a3b8] text-xs font-bold uppercase tracking-wider">Loading...</span>
          </div>
        ) : error || !session ? (
          <div className="flex-1 p-8 text-center">
            <div className="text-rose-500 text-xs font-bold bg-rose-500/10 px-4 py-3 border border-rose-500/20 rounded-xl mb-4">Failed to load session details.</div>
          </div>
        ) : (
          <div className="p-6 space-y-6 flex-1">
            <div className="flex justify-between items-center bg-[#111827]/40 border border-[#1e293b] rounded-xl p-4">
              <div className="flex flex-col">
                <span className="text-[10px] font-bold text-[#94a3b8] uppercase">Timestamp</span>
                <span className="text-xs font-bold text-[#e8ecf1] mt-1">{formatDateTime(session.started_at)}</span>
              </div>
              {session.status === 'interrupted' ? (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500 mr-1.5" />Interrupted
                </span>
              ) : (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#06d6a0]/10 text-[#06d6a0] border border-[#06d6a0]/20">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#06d6a0] mr-1.5" />Completed
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-[#111827]/20 border border-[#1e293b] p-4 rounded-xl">
                <span className="text-[9px] font-bold text-[#94a3b8] uppercase tracking-widest">Total Reps</span>
                <div className="text-2xl font-black text-[#e8ecf1] mt-1">{session.total_reps}</div>
              </div>
              <div className="bg-[#111827]/20 border border-[#1e293b] p-4 rounded-xl">
                <span className="text-[9px] font-bold text-[#94a3b8] uppercase tracking-widest">Burn Estimate</span>
                <div className="text-2xl font-black text-[#e8ecf1] mt-1">
                  {session.total_calories.toFixed(1)} <span className="text-xs font-bold text-[#ff6b35]">Kcal</span>
                </div>
              </div>
              <div className="bg-[#111827]/20 border border-[#1e293b] p-4 rounded-xl">
                <span className="text-[9px] font-bold text-[#94a3b8] uppercase tracking-widest">Duration</span>
                <div className="text-2xl font-black text-[#e8ecf1] mt-1 font-mono">{formatDuration(session.duration_seconds)}</div>
              </div>
              <div className="bg-[#111827]/20 border border-[#1e293b] p-4 rounded-xl">
                <span className="text-[9px] font-bold text-[#94a3b8] uppercase tracking-widest">Avg Form</span>
                <div className={`text-2xl font-black mt-1 ${getScoreColorClass(session.avg_form_score)}`}>
                  {session.avg_form_score != null ? `${Math.round(session.avg_form_score)}%` : '--'}
                </div>
              </div>
            </div>

            {session.form_score_trend && session.form_score_trend.length >= 2 && (
              <div className="bg-[#111827]/10 border border-[#1e293b] p-4 rounded-xl">
                <h4 className="text-[10px] font-bold tracking-widest text-[#94a3b8] uppercase mb-3">Form Score Consistency</h4>
                <div className="w-full flex justify-center">
                  <svg className="w-full h-20 max-w-sm" viewBox="0 0 400 80">
                    <line x1="0" y1="10" x2="400" y2="10" className="stroke-[#1e293b]" strokeWidth="1" strokeDasharray="3" />
                    <line x1="0" y1="40" x2="400" y2="40" className="stroke-[#1e293b]" strokeWidth="1" strokeDasharray="3" />
                    <line x1="0" y1="70" x2="400" y2="70" className="stroke-[#1e293b]" strokeWidth="1" strokeDasharray="3" />
                    <polyline fill="none" stroke="#06d6a0" strokeWidth="3" points={drawTrendLine(session.form_score_trend)} strokeLinecap="round" strokeLinejoin="round" style={{ filter: 'drop-shadow(0 0 4px rgba(6,214,160,0.4))' }} />
                  </svg>
                </div>
              </div>
            )}

            <div className="bg-[#111827]/20 border border-[#1e293b] rounded-xl overflow-hidden">
              <div className="px-4 py-3 bg-[#0a0e1a]/40 border-b border-[#1e293b]">
                <h4 className="text-[10px] font-bold tracking-widest text-[#94a3b8] uppercase">Set Log</h4>
              </div>
              {session.sets && session.sets.length > 0 ? (
                <div className="max-h-60 overflow-y-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[#1e293b] text-[9px] font-bold text-[#94a3b8] uppercase tracking-widest bg-[#0a0e1a]/20">
                        <th className="py-2.5 px-4">Set</th>
                        <th className="py-2.5 px-4">Exercise</th>
                        <th className="py-2.5 px-4 text-center">Reps</th>
                        <th className="py-2.5 px-4 text-right">Avg Form</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1e293b]/30">
                      {session.sets.map(set => (
                        <tr key={set.id} className="hover:bg-[#111827]/20 transition-colors duration-200">
                          <td className="py-2.5 px-4 font-mono text-[#94a3b8]">#{set.set_number}</td>
                          <td className="py-2.5 px-4 font-semibold text-[#e8ecf1] uppercase tracking-wider">{set.exercise.replace('_', ' ').replace('-', ' ')}</td>
                          <td className="py-2.5 px-4 font-bold text-center text-[#e8ecf1]">{set.reps}</td>
                          <td className={`py-2.5 px-4 text-right ${getScoreColorClass(set.avg_form_score)}`}>
                            {set.avg_form_score != null ? `${Math.round(set.avg_form_score)}%` : '--'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-4 text-center text-[10px] text-[#94a3b8] uppercase">No completed sets.</div>
              )}
            </div>

            {session.calorie_segments && session.calorie_segments.length > 0 && (
              <div className="bg-[#111827]/20 border border-[#1e293b] rounded-xl p-4 space-y-3">
                <h4 className="text-[10px] font-bold tracking-widest text-[#94a3b8] uppercase mb-2">Exercise Calories</h4>
                {session.calorie_segments.map((seg, idx) => {
                  const val = seg.calories ?? 0
                  const widthPercent = Math.max(5, (val / maxCalories) * 100)
                  return (
                    <div key={idx} className="flex flex-col space-y-1">
                      <div className="flex justify-between items-baseline text-[10px]">
                        <span className="font-semibold text-[#e8ecf1] uppercase tracking-wider">{seg.exercise.replace('_', ' ').replace('-', ' ')}</span>
                        <span className="font-bold font-mono text-[#ff6b35]">{val.toFixed(1)} Kcal</span>
                      </div>
                      <div className="w-full h-2 bg-[#0a0e1a] rounded-full overflow-hidden">
                        <div className="h-full rounded-full" style={{ width: `${widthPercent}%`, background: 'linear-gradient(to right, #c2410c, #ff6b35)', animation: 'fillBar 0.8s ease-out both', animationDelay: `${idx * 100}ms` }} />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </>
  )
}

// ── Main Component: HistoryView ───────────────────────────
export const HistoryView: React.FC = () => {
  const { data: historyList, isLoading, error } = useSessionHistory(20, 0)
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null)
  const isMobile = useIsMobile()

  const formatDuration = (totalSeconds: number | null): string => {
    if (totalSeconds == null) return '--:--'
    const h = Math.floor(totalSeconds / 3600)
    const m = Math.floor((totalSeconds % 3600) / 60)
    const s = totalSeconds % 60
    if (h > 0) return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
  }

  const formatDate = (isoString: string): string => {
    try {
      return new Date(isoString).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
    } catch { return '--' }
  }

  const getScoreColorClass = (score: number | null): string => {
    if (score == null) return 'text-[#94a3b8]'
    if (score >= 80) return 'text-[#06d6a0] font-bold'
    if (score >= 50) return 'text-amber-400 font-bold'
    return 'text-rose-400 font-bold'
  }

  return (
    <div className="min-h-screen w-full bg-[#0a0e1a] text-[#e8ecf1] flex flex-col items-center p-4 md:p-8 font-sans selection:bg-[#06d6a0] selection:text-black">

      <div className="w-full max-w-4xl border-b border-[#1e293b] pb-4 mb-8 animate-fade-slide-up">
        <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[#e8ecf1] uppercase">Workout History</h1>
        <p className="text-[#94a3b8] text-xs mt-1">Review details of your completed and interrupted sessions.</p>
      </div>

      <div className="w-full max-w-4xl">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center p-12">
            {isMobile ? (
              <div className="w-full space-y-4">
                {[1,2,3].map(i => <div key={i} className="h-28 rounded-2xl skeleton" />)}
              </div>
            ) : (
              <>
                <div className="w-8 h-8 border-2 border-[#06d6a0] border-t-transparent rounded-full animate-spin mb-4" />
                <span className="text-[#94a3b8] text-xs font-bold uppercase tracking-wider">Loading history...</span>
              </>
            )}
          </div>
        ) : error ? (
          <div className="bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs px-4 py-3 rounded-xl">
            <span className="font-bold">Error:</span> {error instanceof Error ? error.message : 'Unknown error'}
          </div>
        ) : !historyList || historyList.length === 0 ? (
          <div className="bg-[#111827]/20 border border-[#1e293b] rounded-2xl p-12 text-center select-none">
            <div className="w-12 h-12 bg-[#111827] border border-[#1e293b] rounded-full flex items-center justify-center mx-auto mb-4 animate-float">
              <svg className="w-6 h-6 text-[#94a3b8]/60" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h2 className="text-sm font-extrabold text-[#e8ecf1] uppercase mb-2">No Sessions Recorded</h2>
            <p className="text-[#94a3b8] text-xs max-w-xs mx-auto leading-relaxed">Start a session from the workspace to begin logging.</p>
          </div>
        ) : isMobile ? (
          // ── MOBILE CARD LAYOUT ────────────────────────
          <div className="space-y-3">
            {historyList.map((summary, idx) => (
              <button
                key={summary.session_id}
                onClick={() => setSelectedSessionId(summary.session_id)}
                className="w-full text-left bg-[#111827]/40 border border-[#1e293b] rounded-2xl p-4 transition-all duration-300 hover:scale-[1.01] hover:border-[#06d6a0]/30 active:scale-[0.99] animate-fade-slide-up"
                style={{ animationDelay: `${idx * 60}ms` }}
              >
                <div className="flex justify-between items-center mb-3">
                  <span className="text-xs font-bold text-[#e8ecf1] group-hover:text-[#06d6a0] transition-colors">{formatDate(summary.started_at)}</span>
                  {summary.status === 'interrupted' ? (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20">Interrupted</span>
                  ) : (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-bold bg-[#06d6a0]/10 text-[#06d6a0] border border-[#06d6a0]/20">Done</span>
                  )}
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { label: 'Reps', value: summary.total_reps.toString(), color: 'text-[#e8ecf1]' },
                    { label: 'Kcal', value: summary.total_calories.toFixed(0), color: 'text-[#ff6b35]' },
                    { label: 'Time', value: formatDuration(summary.duration_seconds), color: 'text-[#e8ecf1]' },
                    { label: 'Form', value: summary.avg_form_score != null ? `${Math.round(summary.avg_form_score)}%` : '--', color: getScoreColorClass(summary.avg_form_score) },
                  ].map((m) => (
                    <div key={m.label} className="flex flex-col items-center bg-[#0a0e1a]/60 rounded-xl py-2 px-1">
                      <span className={`text-sm font-black font-mono ${m.color}`}>{m.value}</span>
                      <span className="text-[8px] font-bold text-[#94a3b8] uppercase tracking-widest mt-0.5">{m.label}</span>
                    </div>
                  ))}
                </div>
              </button>
            ))}
          </div>
        ) : (
          // ── DESKTOP TABLE LAYOUT ──────────────────────
          <div className="bg-[#111827]/20 border border-[#1e293b] rounded-2xl overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.4)]">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#1e293b] text-[10px] font-bold text-[#94a3b8] uppercase tracking-widest bg-[#0a0e1a]/40">
                    <th className="py-4 px-6">Date & Time</th>
                    <th className="py-4 px-6 text-center">Reps</th>
                    <th className="py-4 px-6 text-center">Calories</th>
                    <th className="py-4 px-6 text-center">Duration</th>
                    <th className="py-4 px-6 text-center">Avg Form</th>
                    <th className="py-4 px-6 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1e293b]/40 select-none">
                  {historyList.map((summary, idx) => (
                    <tr
                      key={summary.session_id}
                      onClick={() => setSelectedSessionId(summary.session_id)}
                      className="hover:bg-[#111827]/25 active:bg-[#111827]/40 cursor-pointer transition-all duration-200 group border-l-2 border-l-transparent hover:border-l-[#06d6a0]"
                      style={{ animation: `fadeSlideUp 0.3s ease-out ${idx * 60}ms both` }}
                    >
                      <td className="py-4 px-6 font-bold text-[#e8ecf1] group-hover:text-[#06d6a0] transition-colors duration-200">{formatDate(summary.started_at)}</td>
                      <td className="py-4 px-6 text-center text-[#e8ecf1] font-semibold">{summary.total_reps}</td>
                      <td className="py-4 px-6 text-center text-[#ff6b35] font-semibold font-mono">{summary.total_calories.toFixed(0)} <span className="text-[10px] font-bold">Kcal</span></td>
                      <td className="py-4 px-6 text-center text-[#e8ecf1] font-mono">{formatDuration(summary.duration_seconds)}</td>
                      <td className={`py-4 px-6 text-center ${getScoreColorClass(summary.avg_form_score)}`}>
                        {summary.avg_form_score != null ? `${Math.round(summary.avg_form_score)}%` : '--'}
                      </td>
                      <td className="py-4 px-6 text-right">
                        {summary.status === 'interrupted' ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20">Interrupted</span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-bold bg-[#06d6a0]/10 text-[#06d6a0] border border-[#06d6a0]/20">Completed</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <SessionDetailDrawer sessionId={selectedSessionId} onClose={() => setSelectedSessionId(null)} />
    </div>
  )
}
