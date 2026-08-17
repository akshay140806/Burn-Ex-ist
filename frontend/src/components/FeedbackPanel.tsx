import React, { useState, useEffect, useRef } from 'react'

// ── Count-up hook ─────────────────────────────────────────
function useCountUp(target: number, duration = 400): number {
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

// ── Subcomponent 1: ExerciseLabel ─────────────────────────
interface ExerciseLabelProps {
  exercise: string | null
  confidence: number
}

export const ExerciseLabel: React.FC<ExerciseLabelProps> = ({ exercise, confidence }) => {
  const [exerciseKey, setExerciseKey] = useState(0)

  useEffect(() => {
    setExerciseKey(prev => prev + 1)
  }, [exercise])

  const displayExercise = exercise ? exercise.replace('_', ' ').replace('-', ' ').toUpperCase() : 'DETECTING...'
  const percentage = confidence <= 1.0 ? Math.round(confidence * 100) : Math.round(confidence)
  const displayConfidence = exercise ? `${percentage}%` : '--'

  return (
    <div className="flex flex-col p-4 sm:p-5 bg-[#111827]/40 border border-[#1e293b]/60 rounded-xl backdrop-blur-md relative overflow-hidden transition-all duration-300 hover:scale-[1.02] hover:border-[#3b82f6]/30 active:scale-[0.98]">
      <div className="absolute top-0 right-0 w-8 h-[2px] bg-gradient-to-l from-[#3b82f6] to-transparent" />
      <span className="text-[10px] font-bold tracking-widest text-[#94a3b8] uppercase">Current Exercise</span>
      <div className="flex items-baseline justify-between mt-2">
        <span key={exerciseKey} className="text-lg font-bold tracking-tight text-[#e8ecf1] animate-scale-in" style={{ animationDuration: '0.2s' }}>
          {displayExercise}
        </span>
        <span className={`text-xs font-mono font-bold ${exercise ? 'text-[#3b82f6]' : 'text-[#94a3b8]/50'}`}>
          Conf: {displayConfidence}
        </span>
      </div>
      <div className="w-full h-1 bg-[#0a0e1a] rounded-full mt-3 overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-[#3b82f6]/60 to-[#3b82f6] rounded-full transition-all duration-500"
          style={{ width: exercise ? `${Math.min(percentage, 100)}%` : '0%' }}
        />
      </div>
    </div>
  )
}

// ── Subcomponent 2: RepCounter ────────────────────────────
interface RepCounterProps {
  repCount: number
  setNumber: number
}

export const RepCounter: React.FC<RepCounterProps> = ({ repCount, setNumber }) => {
  const [justIncremented, setJustIncremented] = useState(false)
  const prevRepRef = useRef(repCount)

  useEffect(() => {
    if (repCount !== prevRepRef.current) {
      setJustIncremented(true)
      const timer = setTimeout(() => setJustIncremented(false), 300)
      prevRepRef.current = repCount
      return () => clearTimeout(timer)
    }
  }, [repCount])

  const animatedReps = useCountUp(repCount, 300)

  return (
    <div className="flex flex-col p-4 sm:p-5 bg-[#111827]/40 border border-[#1e293b]/60 rounded-xl backdrop-blur-md relative overflow-hidden transition-all duration-300 hover:scale-[1.02] hover:border-[#06d6a0]/30 active:scale-[0.98]">
      <div className="absolute top-0 right-0 w-8 h-[2px] bg-gradient-to-l from-[#06d6a0] to-transparent" />
      <div className="flex justify-between items-center">
        <span className="text-[10px] font-bold tracking-widest text-[#94a3b8] uppercase">Set Progress</span>
        <span className="text-xs font-mono font-bold text-[#06d6a0] bg-[#06d6a0]/10 px-2 py-0.5 border border-[#06d6a0]/20 rounded-md">
          SET {setNumber}
        </span>
      </div>
      <div className="flex items-baseline justify-center my-2 select-none">
        <span className={`text-5xl sm:text-6xl font-black font-sans tracking-tighter drop-shadow-[0_0_15px_rgba(6,214,160,0.3)] transition-colors duration-150 ${
          justIncremented ? 'text-white animate-bounce-scale' : 'text-[#06d6a0]'
        }`}>
          {Math.round(animatedReps)}
        </span>
        <span className="text-xs font-bold text-[#94a3b8] ml-2 tracking-widest uppercase">Reps</span>
      </div>
    </div>
  )
}

// ── Subcomponent 3: CalorieDisplay ────────────────────────
interface CalorieDisplayProps {
  caloriesRunning: number
}

export const CalorieDisplay: React.FC<CalorieDisplayProps> = ({ caloriesRunning }) => {
  const [flameBounce, setFlameBounce] = useState(false)
  const prevCalRef = useRef(caloriesRunning)

  useEffect(() => {
    if (Math.floor(caloriesRunning) > Math.floor(prevCalRef.current)) {
      setFlameBounce(true)
      const timer = setTimeout(() => setFlameBounce(false), 400)
      prevCalRef.current = caloriesRunning
      return () => clearTimeout(timer)
    }
    prevCalRef.current = caloriesRunning
  }, [caloriesRunning])

  const animatedCals = useCountUp(caloriesRunning, 400)

  return (
    <div className="flex flex-col p-4 sm:p-5 bg-[#111827]/40 border border-[#1e293b]/60 rounded-xl backdrop-blur-md relative overflow-hidden transition-all duration-300 hover:scale-[1.02] hover:border-[#ff6b35]/30 active:scale-[0.98]">
      <div className="absolute top-0 right-0 w-8 h-[2px] bg-gradient-to-l from-[#ff6b35] to-transparent" />
      <div className="flex items-center space-x-1.5">
        <svg className={`w-3.5 h-3.5 text-[#ff6b35] ${flameBounce ? 'animate-bounce-scale' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
        <span className="text-[10px] font-bold tracking-widest text-[#94a3b8] uppercase">Burn Estimate</span>
      </div>
      <div className="flex items-baseline justify-center my-2 select-none">
        <span className="text-4xl font-extrabold tracking-tight text-[#e8ecf1]">
          {animatedCals.toFixed(1)}
        </span>
        <span className="text-xs font-bold text-[#ff6b35] ml-1.5 tracking-wider uppercase">Kcal</span>
      </div>
    </div>
  )
}

// ── Subcomponent 4: FormScoreGauge ────────────────────────
interface FormScoreGaugeProps {
  formScore: number
}

export const FormScoreGauge: React.FC<FormScoreGaugeProps> = ({ formScore }) => {
  const [animatedScore, setAnimatedScore] = useState(0)

  useEffect(() => {
    const startTime = performance.now()
    const duration = 800
    const startScore = animatedScore

    const animate = (now: number) => {
      const elapsed = now - startTime
      const progress = Math.min(elapsed / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      setAnimatedScore(startScore + (formScore - startScore) * eased)
      if (progress < 1) requestAnimationFrame(animate)
    }
    requestAnimationFrame(animate)
  }, [formScore])

  let colorClass = 'text-rose-500 stroke-rose-500'
  let bgGlow = 'rgba(239,68,68,0.2)'
  let labelText = 'Poor'
  let labelColor = 'text-rose-400'

  if (formScore >= 80) {
    colorClass = 'text-[#06d6a0] stroke-[#06d6a0]'
    bgGlow = 'rgba(6,214,160,0.2)'
    labelText = 'Excellent'
    labelColor = 'text-[#06d6a0]'
  } else if (formScore >= 50) {
    colorClass = 'text-amber-400 stroke-amber-400'
    bgGlow = 'rgba(251,191,36,0.2)'
    labelText = 'Average'
    labelColor = 'text-amber-400'
  }

  const radius = 28
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (animatedScore / 100) * circumference

  return (
    <div className="flex items-center justify-between p-4 sm:p-5 bg-[#111827]/40 border border-[#1e293b]/60 rounded-xl backdrop-blur-md relative overflow-hidden transition-all duration-300 hover:scale-[1.02] hover:border-[#06d6a0]/30 active:scale-[0.98]">
      <div className="absolute top-0 right-0 w-8 h-[2px] bg-gradient-to-l from-[#06d6a0] to-transparent" />
      <div className="flex flex-col">
        <span className="text-[10px] font-bold tracking-widest text-[#94a3b8] uppercase">Form Quality</span>
        <span className="text-2xl font-black text-[#e8ecf1] mt-1">{Math.round(animatedScore)}</span>
        <span className={`text-[10px] font-bold uppercase tracking-wider mt-1.5 ${labelColor}`}>{labelText}</span>
      </div>
      <div className="relative w-16 h-16 sm:w-20 sm:h-20 flex items-center justify-center">
        <svg className="w-full h-full transform -rotate-90" viewBox="0 0 64 64">
          <circle cx="32" cy="32" r={radius} className="stroke-[#1e293b]" strokeWidth="4.5" fill="transparent" />
          <circle
            cx="32" cy="32" r={radius}
            className={`transition-all duration-300 ${colorClass}`}
            strokeWidth="4.5"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            fill="transparent"
            style={{ filter: `drop-shadow(0 0 6px ${bgGlow})`, transition: 'stroke-dashoffset 0.8s ease-out' }}
          />
        </svg>
        <span className="absolute text-[11px] font-mono font-bold text-[#e8ecf1]/70">%</span>
      </div>
    </div>
  )
}

// ── Subcomponent 5: CorrectionCues ────────────────────────
interface CorrectionCuesProps {
  exercise: string | null
  corrections: string[]
  warning: string | null
}

export const CorrectionCues: React.FC<CorrectionCuesProps> = ({ exercise, corrections, warning }) => {
  const visibleCues = corrections.slice(0, 2)
  const showPositive = !!exercise && visibleCues.length === 0 && !warning
  const [cuesKey, setCuesKey] = useState(0)

  useEffect(() => {
    setCuesKey(prev => prev + 1)
  }, [corrections.length, showPositive])

  return (
    <div className="flex flex-col p-4 bg-[#111827]/30 border border-[#1e293b]/40 rounded-xl backdrop-blur-md col-span-1 sm:col-span-2">
      <span className="text-[10px] font-bold tracking-widest text-[#94a3b8] uppercase mb-3">
        Active Correction Alerts
      </span>

      {showPositive ? (
        <div key={cuesKey} className="flex items-center space-x-2 py-3 px-4 bg-[#06d6a0]/5 border border-[#06d6a0]/10 rounded-lg text-[#06d6a0] text-xs font-semibold animate-fade-slide-up">
          <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>Form looks solid. Keep it up!</span>
        </div>
      ) : visibleCues.length > 0 ? (
        <div key={cuesKey} className="space-y-2">
          {visibleCues.map((cue, idx) => (
            <div
              key={`${cue}-${idx}`}
              className="flex items-center space-x-3 py-3 px-4 bg-rose-950/20 border border-rose-500/20 rounded-lg text-rose-300 text-xs font-semibold animate-head-shake"
              style={{ animationDelay: `${idx * 100}ms` }}
            >
              <svg className="w-4 h-4 text-rose-500 shrink-0 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <span>{cue}</span>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex items-center space-x-2 py-3 px-4 bg-[#1e293b]/30 border border-[#1e293b]/30 rounded-lg text-[#94a3b8] text-xs font-semibold">
          <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>Waiting for clear frame...</span>
        </div>
      )}
    </div>
  )
}

// ── Main Component: FeedbackPanel ─────────────────────────
interface FeedbackPanelProps {
  exercise: string | null
  confidence: number
  repCount: number
  setNumber: number
  caloriesRunning: number
  formScore: number
  corrections: string[]
  warning: string | null
}

export const FeedbackPanel: React.FC<FeedbackPanelProps> = ({
  exercise, confidence, repCount, setNumber, caloriesRunning, formScore, corrections, warning,
}) => {
  return (
    <div className="w-full bg-[#0a0e1a]/80 backdrop-blur-2xl border border-[#1e293b] rounded-2xl p-4 sm:p-6 shadow-[0_30px_60px_rgba(0,0,0,0.8)] relative">
      <div className="absolute top-0 left-0 w-32 h-32 bg-[#3b82f6]/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-32 h-32 bg-[#06d6a0]/5 rounded-full blur-3xl pointer-events-none" />

      <div className="flex items-center justify-between pb-4 border-b border-[#1e293b] mb-6 animate-fade-slide-up">
        <h3 className="text-xs sm:text-sm font-extrabold tracking-wider text-[#94a3b8] uppercase">
          Real-time Workout HUD
        </h3>
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#111827] text-[#94a3b8] border border-[#1e293b]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#06d6a0] mr-1.5 animate-ping" />
          Live
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
        <div className="animate-fade-slide-up" style={{ animationDelay: '0ms' }}>
          <ExerciseLabel exercise={exercise} confidence={confidence} />
        </div>
        <div className="animate-fade-slide-up" style={{ animationDelay: '60ms' }}>
          <RepCounter repCount={repCount} setNumber={setNumber} />
        </div>
        <div className="animate-fade-slide-up" style={{ animationDelay: '120ms' }}>
          <CalorieDisplay caloriesRunning={caloriesRunning} />
        </div>
        <div className="animate-fade-slide-up" style={{ animationDelay: '180ms' }}>
          <FormScoreGauge formScore={formScore} />
        </div>
        <div className="animate-fade-slide-up sm:col-span-2" style={{ animationDelay: '240ms' }}>
          <CorrectionCues exercise={exercise} corrections={corrections} warning={warning} />
        </div>
      </div>
    </div>
  )
}
