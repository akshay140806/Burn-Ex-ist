import React, { useState, useEffect, useRef } from 'react'
import { useSessionDetail } from '../lib/queryClient'

interface SessionSummaryViewProps {
  sessionId: string
  onClose: () => void
}

// ── Count-up hook ─────────────────────────────────────────
function useCountUp(target: number, duration = 800): number {
  const [display, setDisplay] = useState(0)
  const prevRef = useRef(0)
  useEffect(() => {
    const start = prevRef.current
    const end = target
    const startTime = performance.now()
    const animate = (now: number) => {
      const elapsed = now - startTime
      const progress = Math.min(elapsed / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplay(start + (end - start) * eased)
      if (progress < 1) requestAnimationFrame(animate)
      else prevRef.current = end
    }
    requestAnimationFrame(animate)
  }, [target, duration])
  return display
}

// ── Mobile detection ──────────────────────────────────────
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

export const SessionSummaryView: React.FC<SessionSummaryViewProps> = ({ sessionId, onClose }) => {
  const { data: session, isLoading, error } = useSessionDetail(sessionId)
  const isMobile = useIsMobile()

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
      return new Date(isoString).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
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
    const width = 500, height = 80, padding = 10
    return trend.map((score, idx) => {
      const x = padding + (idx / (trend.length - 1)) * (width - padding * 2)
      const y = padding + (height - padding * 2) - (score / 100) * (height - padding * 2)
      return `${x},${y}`
    }).join(' ')
  }

  if (isLoading) {
    return (
      <div className="min-h-screen w-full bg-[#0a0e1a] flex flex-col items-center justify-center p-4">
        <div className="w-10 h-10 border-2 border-[#06d6a0] border-t-transparent rounded-full animate-spin mb-4" />
        <span className="text-[#94a3b8] text-xs font-bold uppercase tracking-wider">Loading Session Summary...</span>
      </div>
    )
  }

  if (error || !session) {
    return (
      <div className="min-h-screen w-full bg-[#0a0e1a] flex flex-col items-center justify-center p-4 text-center">
        <div className="text-rose-500 text-xs font-bold bg-rose-500/10 px-4 py-3 border border-rose-500/20 rounded-xl max-w-sm mb-4">
          Failed to load session: {error instanceof Error ? error.message : 'Unknown error'}
        </div>
        <button onClick={onClose} className="px-6 py-2.5 bg-[#111827] border border-[#1e293b] hover:bg-[#1e293b] text-[#e8ecf1] rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-300 hover:scale-105 active:scale-95">
          Return to Dashboard
        </button>
      </div>
    )
  }

  const maxCaloriesRaw = session.calorie_segments?.length > 0
    ? Math.max(...session.calorie_segments.map(seg => seg.calories ?? 0)) : 1
  const maxCalories = maxCaloriesRaw <= 0 ? 1 : maxCaloriesRaw

  const animatedReps = useCountUp(session.total_reps, 800)
  const animatedCals = useCountUp(session.total_calories, 800)
  const animatedDuration = useCountUp(session.duration_seconds ?? 0, 800)
  const animatedForm = useCountUp(session.avg_form_score ?? 0, 800)

  return (
    <div className="min-h-screen w-full bg-gradient-to-tr from-[#0a0e1a] via-[#0a0e1a] to-[#111827] text-[#e8ecf1] flex flex-col items-center p-4 md:p-8 font-sans selection:bg-[#06d6a0] selection:text-black animate-fade-slide-up">

      {/* Header */}
      <div className="w-full max-w-4xl flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-[#1e293b] pb-4 mb-8 gap-4 animate-fade-slide-up">
        <div>
          <span className="text-[10px] font-bold tracking-widest text-[#94a3b8] uppercase">Workout Summary</span>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[#e8ecf1] uppercase mt-0.5">Session Report</h1>
          <p className="text-[#94a3b8] text-xs mt-1 font-mono">{formatDateTime(session.started_at)}</p>
        </div>
        <div className="flex items-center space-x-2 animate-scale-in" style={{ animationDelay: '200ms' }}>
          {session.status === 'interrupted' ? (
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-rose-500/10 text-rose-400 border border-rose-500/25 animate-head-shake">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500 mr-2 animate-pulse" />Interrupted
            </span>
          ) : (
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-[#06d6a0]/10 text-[#06d6a0] border border-[#06d6a0]/25 animate-bounce-scale" style={{ animationDelay: '300ms' }}>
              <span className="w-1.5 h-1.5 rounded-full bg-[#06d6a0] mr-2" />Completed
            </span>
          )}
        </div>
      </div>

      <div className="w-full max-w-4xl space-y-6">

        {/* Core Metrics */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          {[
            { label: 'Total Reps', value: Math.round(animatedReps).toString(), color: 'text-[#e8ecf1]', delay: '0ms' },
            { label: 'Energy Burned', value: animatedCals.toFixed(1), color: 'text-[#ff6b35]', delay: '80ms', unit: 'Kcal' },
            { label: 'Duration', value: formatDuration(Math.round(animatedDuration)), color: 'text-[#e8ecf1]', delay: '160ms', mono: true },
            { label: 'Avg Form Score', value: Math.round(animatedForm).toString(), color: getScoreColorClass(session.avg_form_score), delay: '240ms', unit: '%' },
          ].map((m, idx) => (
            <div
              key={idx}
              className="flex flex-col p-4 sm:p-5 bg-[#111827]/30 border border-[#1e293b]/80 rounded-2xl relative overflow-hidden group transition-all duration-300 hover:scale-[1.02] animate-fade-slide-up"
              style={{ animationDelay: m.delay }}
            >
              <span className="text-[10px] font-bold tracking-widest text-[#94a3b8] uppercase">{m.label}</span>
              <span className={`text-2xl sm:text-3xl font-black mt-2 ${m.color} ${m.mono ? 'font-mono' : ''}`}>
                {m.value}{m.unit === 'Kcal' && <span className="text-xs font-bold text-[#ff6b35]"> Kcal</span>}
                {m.unit === '%' && <span className="text-xs">%</span>}
              </span>
            </div>
          ))}
        </div>

        {/* Form Trend Sparkline */}
        {session.form_score_trend && session.form_score_trend.length >= 2 && (
          <div className="bg-[#111827]/20 border border-[#1e293b]/80 rounded-2xl p-6 relative overflow-hidden animate-fade-slide-up" style={{ animationDelay: '300ms' }}>
            <h3 className="text-xs font-bold tracking-wider text-[#94a3b8] uppercase mb-4">Form Consistency Trend</h3>
            <div className="w-full flex justify-center py-2">
              <svg className="w-full h-24 max-w-lg" viewBox="0 0 500 80">
                <line x1="0" y1="10" x2="500" y2="10" className="stroke-[#1e293b]" strokeWidth="1" strokeDasharray="3" opacity="0.5" />
                <line x1="0" y1="40" x2="500" y2="40" className="stroke-[#1e293b]" strokeWidth="1" strokeDasharray="3" opacity="0.5" />
                <line x1="0" y1="70" x2="500" y2="70" className="stroke-[#1e293b]" strokeWidth="1" strokeDasharray="3" opacity="0.5" />
                <polyline
                  fill="none" stroke="#06d6a0" strokeWidth="3.5"
                  points={drawTrendLine(session.form_score_trend)}
                  strokeLinecap="round" strokeLinejoin="round"
                  style={{ filter: 'drop-shadow(0 0 4px rgba(6,214,160,0.4))', strokeDasharray: 1000, strokeDashoffset: 1000, animation: 'drawLine 1.5s ease-out 0.5s forwards' }}
                />
              </svg>
            </div>
            <div className="flex justify-between text-[10px] font-bold text-[#94a3b8] uppercase px-2 mt-2">
              <span>Start</span><span>Form Score (%)</span><span>Finish</span>
            </div>
          </div>
        )}

        {/* Set Breakdown */}
        <div className="bg-[#111827]/20 border border-[#1e293b]/80 rounded-2xl overflow-hidden animate-fade-slide-up" style={{ animationDelay: '400ms' }}>
          <div className="p-6 border-b border-[#1e293b]">
            <h3 className="text-xs font-bold tracking-wider text-[#94a3b8] uppercase">Set Breakdown</h3>
          </div>
          {session.sets && session.sets.length > 0 ? (
            isMobile ? (
              <div className="p-4 space-y-3">
                {session.sets.map((set, idx) => (
                  <div key={set.id} className="flex items-center justify-between p-3 bg-[#0a0e1a]/40 rounded-xl animate-fade-slide-up" style={{ animationDelay: `${idx * 60}ms` }}>
                    <div className="flex items-center space-x-3">
                      <span className="text-xs font-mono font-bold text-[#06d6a0]">#{set.set_number}</span>
                      <span className="text-xs font-semibold text-[#e8ecf1] uppercase tracking-wider">{set.exercise.replace('_', ' ')}</span>
                    </div>
                    <div className="flex items-center space-x-3">
                      <span className="text-xs font-bold text-[#e8ecf1]">{set.reps} reps</span>
                      <span className={`text-xs ${getScoreColorClass(set.avg_form_score)}`}>
                        {set.avg_form_score != null ? `${Math.round(set.avg_form_score)}%` : '--'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#1e293b] text-[10px] font-bold text-[#94a3b8] uppercase tracking-widest bg-[#0a0e1a]/40">
                      <th className="py-4 px-6">Set</th><th className="py-4 px-6">Exercise</th><th className="py-4 px-6 text-center">Reps</th><th className="py-4 px-6 text-right">Avg Form</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1e293b]/40 text-xs">
                    {session.sets.map((set) => (
                      <tr key={set.id} className="hover:bg-[#111827]/10 transition-colors duration-200">
                        <td className="py-4 px-6 font-mono font-bold text-[#94a3b8]">#{set.set_number}</td>
                        <td className="py-4 px-6 font-semibold text-[#e8ecf1] uppercase tracking-wide">{set.exercise.replace('_', ' ')}</td>
                        <td className="py-4 px-6 font-bold text-center text-[#e8ecf1]">{set.reps}</td>
                        <td className={`py-4 px-6 text-right ${getScoreColorClass(set.avg_form_score)}`}>
                          {set.avg_form_score != null ? `${Math.round(set.avg_form_score)}%` : '--'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          ) : (
            <div className="p-8 text-center text-xs text-[#94a3b8] uppercase">No complete set logs recorded.</div>
          )}
        </div>

        {/* Calorie Breakdown */}
        {session.calorie_segments && session.calorie_segments.length > 0 && (
          <div className="bg-[#111827]/20 border border-[#1e293b]/80 rounded-2xl p-6 animate-fade-slide-up" style={{ animationDelay: '500ms' }}>
            <h3 className="text-xs font-bold tracking-wider text-[#94a3b8] uppercase mb-5">Calorie Breakdown</h3>
            <div className="space-y-4">
              {session.calorie_segments.map((seg, idx) => {
                const cVal = seg.calories ?? 0
                const percent = Math.max(5, (cVal / maxCalories) * 100)
                return (
                  <div key={idx} className="flex flex-col space-y-1.5 animate-fade-slide-up" style={{ animationDelay: `${idx * 100}ms` }}>
                    <div className="flex justify-between items-baseline text-xs">
                      <span className="font-semibold text-[#e8ecf1] uppercase tracking-wide">{seg.exercise.replace('_', ' ')}</span>
                      <div className="space-x-2 font-mono text-[11px]">
                        <span className="text-[#94a3b8]">{formatDuration(seg.duration_seconds)}</span>
                        <span className="font-bold text-[#ff6b35]">{cVal.toFixed(1)} Kcal</span>
                      </div>
                    </div>
                    <div className="w-full h-2.5 bg-[#0a0e1a] rounded-full overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${percent}%`, background: 'linear-gradient(to right, #c2410c, #ff6b35)', animation: 'fillBar 0.8s ease-out both', animationDelay: `${idx * 100}ms` }} />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Close Button */}
        <div className="flex justify-center pt-4 animate-fade-slide-up" style={{ animationDelay: '600ms' }}>
          <button
            onClick={onClose}
            className="px-8 py-4 bg-[#06d6a0] hover:bg-[#05c492] text-[#0a0e1a] font-black text-sm uppercase tracking-widest rounded-xl transition-all duration-300 shadow-[0_10px_30px_rgba(6,214,160,0.2)] hover:shadow-[0_12px_35px_rgba(6,214,160,0.3)] hover:scale-[1.03] active:scale-[0.97] animate-pulse-glow"
            style={{ animationDuration: '2s' }}
          >
            Acknowledge & Close
          </button>
        </div>
      </div>
    </div>
  )
}
