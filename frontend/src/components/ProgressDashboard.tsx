import React, { useState, useEffect, useRef } from 'react'
import {
  useProgressCalories,
  useProgressForm,
  useStreaks,
  useGoalsProgress,
} from '../lib/queryClient'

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

// ── Subcomponent 1: StreakWidget ──────────────────────────
interface StreakWidgetProps { userId: number }

export const StreakWidget: React.FC<StreakWidgetProps> = ({ userId }) => {
  const { data: streak, isLoading, error } = useStreaks(userId)
  const animatedStreak = useCountUp(streak?.current ?? 0, 800)

  if (isLoading) return <div className="h-28 bg-[#111827]/30 border border-[#1e293b] rounded-2xl skeleton" />
  if (error || !streak) return null

  return (
    <div className="flex items-center justify-between p-5 sm:p-6 bg-[#111827]/40 border border-[#1e293b] rounded-2xl relative overflow-hidden group transition-all duration-300 hover:scale-[1.02] hover:border-[#ff6b35]/30" style={{ animationDelay: '0ms' }}>
      <div className="absolute -top-12 -right-12 w-28 h-28 bg-[#ff6b35]/5 rounded-full blur-2xl pointer-events-none transition-all duration-300 group-hover:bg-[#ff6b35]/10" />
      <div className="flex flex-col">
        <span className="text-[10px] font-bold tracking-widest text-[#94a3b8] uppercase">Activity Streak</span>
        <div className="flex items-baseline space-x-1.5 mt-2">
          <span className="text-3xl sm:text-4xl font-black text-[#e8ecf1]">{Math.round(animatedStreak)}</span>
          <span className="text-xs font-bold text-[#94a3b8] uppercase tracking-widest">Days</span>
        </div>
        <span className="text-[9px] font-bold text-[#ff6b35] uppercase mt-1 opacity-0 animate-fade-slide-up" style={{ animationDelay: '900ms', animationFillMode: 'forwards' }}>
          Best Streak: {streak.best} Days
        </span>
      </div>
      <div className="w-14 h-14 bg-[#ff6b35]/10 border border-[#ff6b35]/20 rounded-2xl flex items-center justify-center animate-float">
        <svg className="w-8 h-8 text-[#ff6b35]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      </div>
    </div>
  )
}

// ── Subcomponent 2: GoalsWidget ───────────────────────────
interface GoalsWidgetProps { userId: number }

export const GoalsWidget: React.FC<GoalsWidgetProps> = ({ userId }) => {
  const { data: progressItems, isLoading, error } = useGoalsProgress(userId)

  if (isLoading) return <div className="h-36 bg-[#111827]/30 border border-[#1e293b] rounded-2xl skeleton" />
  if (error || !progressItems || progressItems.length === 0) {
    return (
      <div className="p-5 sm:p-6 bg-[#111827]/40 border border-[#1e293b] rounded-2xl flex flex-col justify-center text-center">
        <span className="text-[10px] font-bold tracking-widest text-[#94a3b8] uppercase">Goals Tracker</span>
        <span className="text-[#94a3b8] text-xs mt-3 uppercase">No active calorie goals configured.</span>
      </div>
    )
  }

  return (
    <div className="p-5 sm:p-6 bg-[#111827]/40 border border-[#1e293b] rounded-2xl relative overflow-hidden flex flex-col justify-between h-full transition-all duration-300 hover:scale-[1.02] hover:border-[#06d6a0]/30" style={{ animationDelay: '100ms' }}>
      <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-[#06d6a0]/5 to-transparent rounded-full blur-2xl pointer-events-none" />
      <span className="text-[10px] font-bold tracking-widest text-[#94a3b8] uppercase mb-4 block">Active Calorie Goals</span>
      <div className="space-y-4">
        {progressItems.map((item, idx) => {
          const target = item.target_calories
          const achieved = item.achieved_calories
          const ratio = target > 0 ? achieved / target : 0
          const percent = Math.min(Math.round(ratio * 100), 100)
          return (
            <div key={idx} className="flex flex-col space-y-1">
              <div className="flex justify-between items-center text-xs">
                <span className="font-bold text-[#e8ecf1] uppercase tracking-wider">{item.type} Goal</span>
                <span className="font-mono font-bold text-[#94a3b8]">
                  {achieved.toFixed(0)} / {target.toFixed(0)} <span className="text-[10px] text-[#94a3b8]/60">Kcal</span>
                </span>
              </div>
              <div className="flex items-center space-x-3">
                <div className="flex-1 h-2 sm:h-3 bg-[#0a0e1a] rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: item.achieved ? '100%' : `${percent}%`,
                      background: item.achieved ? 'linear-gradient(to right, #059669, #06d6a0)' : 'linear-gradient(to right, #2563eb, #3b82f6)',
                      animation: 'fillBar 0.8s ease-out both',
                      animationDelay: `${idx * 200}ms`,
                    }}
                  />
                </div>
                {item.achieved ? (
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[8px] font-black bg-[#06d6a0]/10 text-[#06d6a0] border border-[#06d6a0]/25 uppercase tracking-widest animate-pulse">
                    Achieved
                  </span>
                ) : (
                  <span className="text-[10px] font-mono font-bold text-[#94a3b8]/60 w-8 text-right">{percent}%</span>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ── Subcomponent 3: CalorieTimelineChart ──────────────────
interface CalorieTimelineChartProps { userId: number }

export const CalorieTimelineChart: React.FC<CalorieTimelineChartProps> = ({ userId }) => {
  const { data: history, isLoading, error } = useProgressCalories(userId)

  if (isLoading) return <div className="h-64 bg-[#111827]/30 border border-[#1e293b] rounded-2xl skeleton" />
  if (error) return <div className="h-64 bg-[#111827]/40 border border-[#1e293b] rounded-2xl p-6 text-center text-xs text-rose-500">Failed to load calories timeline.</div>

  if (!history || history.length === 0) {
    return (
      <div className="bg-[#111827]/20 border border-[#1e293b] rounded-2xl p-6 flex flex-col justify-center items-center text-center h-64 select-none">
        <div className="w-10 h-10 bg-[#111827] border border-[#1e293b] rounded-full flex items-center justify-center mb-3 animate-float">
          <svg className="w-5 h-5 text-[#94a3b8]/60" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
        </div>
        <h4 className="text-xs font-extrabold text-[#e8ecf1] uppercase mb-1">No Activity Data</h4>
        <p className="text-[#94a3b8] text-[10px] max-w-xs uppercase leading-relaxed">Calorie timeline will populate once you complete workout sessions.</p>
      </div>
    )
  }

  const maxCaloriesRaw = Math.max(...history.map(d => d.calories))
  const maxCalories = maxCaloriesRaw <= 0 ? 1 : maxCaloriesRaw
  const displayHistory = history.slice(-15)

  return (
    <div className="bg-[#111827]/20 border border-[#1e293b] rounded-2xl p-6 flex flex-col h-64 transition-all duration-300 hover:scale-[1.01]">
      <h3 className="text-xs font-bold tracking-wider text-[#94a3b8] uppercase mb-6">Calorie Burn Timeline</h3>
      <div className="flex-1 flex items-end justify-between space-x-1.5 h-full relative">
        <div className="absolute inset-x-0 top-0 h-[1px] bg-[#0a0e1a] border-t border-[#1e293b]/60" />
        <div className="absolute inset-x-0 top-1/2 h-[1px] bg-[#0a0e1a] border-t border-[#1e293b]/40" />

        {displayHistory.map((entry, idx) => {
          const ratio = entry.calories / maxCalories
          const heightPercent = Math.max(4, ratio * 85)
          return (
            <div key={idx} className="flex-1 flex flex-col items-center group relative h-full justify-end">
              <div className="absolute bottom-full mb-1 opacity-0 group-hover:opacity-100 transition-all duration-300 z-10 pointer-events-none bg-[#0a0e1a] border border-[#1e293b] text-[9px] font-mono text-[#ff6b35] px-1.5 py-0.5 rounded shadow-lg whitespace-nowrap scale-90 group-hover:scale-100">
                {entry.calories.toFixed(0)} Kcal
              </div>
              <div
                className="w-full rounded-t-sm transition-all duration-300 group-hover:shadow-[0_0_15px_rgba(255,107,53,0.25)]"
                style={{
                  height: `${heightPercent}%`,
                  background: 'linear-gradient(to top, #c2410c, #ff6b35)',
                  animation: `fillBar 0.6s ease-out both`,
                  animationDelay: `${idx * 50}ms`,
                }}
              />
              <span className="text-[8px] font-mono font-bold text-[#94a3b8]/60 mt-2 select-none uppercase">#{idx + 1}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ── Subcomponent 4: FormTrendChart ────────────────────────
interface FormTrendChartProps { userId: number }

export const FormTrendChart: React.FC<FormTrendChartProps> = ({ userId }) => {
  const { data: formTrends, isLoading, error } = useProgressForm(userId)

  if (isLoading) return <div className="h-64 bg-[#111827]/30 border border-[#1e293b] rounded-2xl skeleton" />
  if (error) return <div className="h-64 bg-[#111827]/40 border border-[#1e293b] rounded-2xl p-6 text-center text-xs text-rose-500">Failed to load form trends.</div>

  if (!formTrends || formTrends.length === 0) {
    return (
      <div className="bg-[#111827]/20 border border-[#1e293b] rounded-2xl p-6 flex flex-col justify-center items-center text-center h-64 select-none">
        <div className="w-10 h-10 bg-[#111827] border border-[#1e293b] rounded-full flex items-center justify-center mb-3 animate-float">
          <svg className="w-5 h-5 text-[#94a3b8]/60" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
        </div>
        <h4 className="text-xs font-extrabold text-[#e8ecf1] uppercase mb-1">No Form Trends</h4>
        <p className="text-[#94a3b8] text-[10px] max-w-xs uppercase leading-relaxed">Form score trend lines will plot once you perform exercises.</p>
      </div>
    )
  }

  const drawSparkline = (trend: number[]): string => {
    if (trend.length < 2) return ''
    const width = 120
    const height = 30
    return trend.map((score, idx) => {
      const x = (idx / (trend.length - 1)) * width
      const y = height - (score / 100) * height
      return `${x},${y}`
    }).join(' ')
  }

  return (
    <div className="bg-[#111827]/20 border border-[#1e293b] rounded-2xl p-6 flex flex-col h-64 overflow-y-auto transition-all duration-300 hover:scale-[1.01]">
      <h3 className="text-xs font-bold tracking-wider text-[#94a3b8] uppercase mb-4">Biomechanics Form Trends</h3>
      <div className="space-y-4 flex-1">
        {formTrends.map((trendData, idx) => {
          const exName = trendData.exercise.replace('_', ' ').replace('-', ' ').toUpperCase()
          const scores = trendData.trend || []
          const latestScore = scores.length > 0 ? scores[scores.length - 1] : null
          let scoreColor = 'text-[#94a3b8]'
          if (latestScore != null) {
            if (latestScore >= 80) scoreColor = 'text-[#06d6a0] font-bold'
            else if (latestScore >= 50) scoreColor = 'text-amber-400 font-bold'
            else scoreColor = 'text-rose-400 font-bold'
          }

          return (
            <div key={idx} className="flex items-center justify-between py-2 border-b border-[#1e293b]/40 last:border-0 animate-fade-slide-up" style={{ animationDelay: `${idx * 80}ms` }}>
              <div className="flex flex-col">
                <span className="text-[11px] font-bold text-[#e8ecf1] tracking-wide">{exName}</span>
                <span className={`text-[10px] mt-0.5 ${scoreColor}`}>Latest: {latestScore != null ? `${Math.round(latestScore)}%` : '--'}</span>
              </div>
              {scores.length >= 2 ? (
                <svg className="w-28 h-8" viewBox="0 0 120 30">
                  <defs>
                    <filter id={`glow-${idx}`}>
                      <feGaussianBlur stdDeviation="2" result="blur" />
                      <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
                    </filter>
                  </defs>
                  <polyline
                    fill="none"
                    stroke="#06d6a0"
                    strokeWidth="2.5"
                    points={drawSparkline(scores)}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    filter={`url(#glow-${idx})`}
                    style={{ strokeDasharray: 500, strokeDashoffset: 500, animation: `drawLine 1.2s ease-out ${idx * 0.1}s forwards` }}
                  />
                </svg>
              ) : (
                <span className="text-[9px] font-mono text-[#94a3b8]/60 uppercase">Not enough data</span>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ── Main Component: ProgressDashboard ─────────────────────
export const ProgressDashboard: React.FC = () => {
  const defaultUserId = 1

  return (
    <div className="min-h-screen w-full bg-[#0a0e1a] text-[#e8ecf1] flex flex-col items-center p-4 md:p-8 font-sans selection:bg-[#06d6a0] selection:text-black">
      <div className="w-full max-w-4xl border-b border-[#1e293b] pb-4 mb-8 animate-fade-slide-up">
        <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[#e8ecf1] uppercase">Performance Dashboard</h1>
        <p className="text-[#94a3b8] text-xs mt-1 hidden sm:block">Review daily calorie milestones, activity consistency, and biomechanics accuracy trends.</p>
      </div>

      <div className="w-full max-w-4xl space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="animate-fade-slide-up" style={{ animationDelay: '0ms' }}><StreakWidget userId={defaultUserId} /></div>
          <div className="animate-fade-slide-up" style={{ animationDelay: '100ms' }}><GoalsWidget userId={defaultUserId} /></div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="animate-fade-slide-up" style={{ animationDelay: '200ms' }}><CalorieTimelineChart userId={defaultUserId} /></div>
          <div className="animate-fade-slide-up" style={{ animationDelay: '300ms' }}><FormTrendChart userId={defaultUserId} /></div>
        </div>
      </div>
    </div>
  )
}
