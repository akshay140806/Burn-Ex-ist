import React, { useState, useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useUserProfile } from '../lib/queryClient'
import { useSessionLifecycle } from '../hooks/useSessionLifecycle'
import { API_BASE } from '../lib/api'

const DEFAULT_USER_ID = 1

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

// ── Fitness goal options ──────────────────────────────────
const FITNESS_GOALS = [
  {
    value: 'lose_weight', label: 'Lose Weight', desc: 'Burn fat, reduce body weight',
    svg: (<svg viewBox="0 0 60 100" className="w-full h-full" fill="currentColor"><ellipse cx="30" cy="12" rx="10" ry="11" /><ellipse cx="30" cy="42" rx="18" ry="22" /><ellipse cx="30" cy="72" rx="14" ry="18" /><rect x="14" y="60" width="8" height="28" rx="4" /><rect x="38" y="60" width="8" height="28" rx="4" /><rect x="12" y="30" width="7" height="22" rx="3.5" /><rect x="41" y="30" width="7" height="22" rx="3.5" /></svg>),
  },
  {
    value: 'get_toned', label: 'Get Toned', desc: 'Lean, defined physique',
    svg: (<svg viewBox="0 0 60 100" className="w-full h-full" fill="currentColor"><ellipse cx="30" cy="11" rx="9" ry="10" /><ellipse cx="30" cy="38" rx="14" ry="18" /><ellipse cx="30" cy="68" rx="11" ry="16" /><rect x="17" y="58" width="7" height="30" rx="3.5" /><rect x="36" y="58" width="7" height="30" rx="3.5" /><rect x="13" y="28" width="6" height="20" rx="3" /><rect x="41" y="28" width="6" height="20" rx="3" /></svg>),
  },
  {
    value: 'build_muscle', label: 'Build Muscle', desc: 'Increase muscle mass',
    svg: (<svg viewBox="0 0 60 100" className="w-full h-full" fill="currentColor"><ellipse cx="30" cy="11" rx="9" ry="10" /><ellipse cx="30" cy="38" rx="20" ry="19" /><ellipse cx="30" cy="68" rx="13" ry="16" /><rect x="16" y="58" width="8" height="30" rx="4" /><rect x="36" y="58" width="8" height="30" rx="4" /><rect x="8" y="26" width="9" height="22" rx="4.5" /><rect x="43" y="26" width="9" height="22" rx="4.5" /></svg>),
  },
  {
    value: 'stay_fit', label: 'Stay Fit', desc: 'Maintain current fitness',
    svg: (<svg viewBox="0 0 60 100" className="w-full h-full" fill="currentColor"><ellipse cx="30" cy="11" rx="9" ry="10" /><ellipse cx="30" cy="38" rx="15" ry="18" /><ellipse cx="30" cy="68" rx="11" ry="16" /><rect x="18" y="58" width="7" height="30" rx="3.5" /><rect x="35" y="58" width="7" height="30" rx="3.5" /><rect x="13" y="27" width="7" height="20" rx="3.5" /><rect x="40" y="27" width="7" height="20" rx="3.5" /></svg>),
  },
  {
    value: 'improve_endurance', label: 'Endurance', desc: 'Cardio, stamina, performance',
    svg: (<svg viewBox="0 0 60 100" className="w-full h-full" fill="currentColor"><ellipse cx="30" cy="11" rx="8" ry="9" /><ellipse cx="30" cy="37" rx="12" ry="16" /><ellipse cx="30" cy="66" rx="9" ry="15" /><rect x="19" y="57" width="6" height="32" rx="3" /><rect x="35" y="57" width="6" height="32" rx="3" /><rect x="14" y="27" width="6" height="19" rx="3" /><rect x="40" y="27" width="6" height="19" rx="3" /></svg>),
  },
]

// ── Component ─────────────────────────────────────────────
export const ProfileView: React.FC = () => {
  const queryClient = useQueryClient()
  const { data: user, isLoading, error } = useUserProfile(DEFAULT_USER_ID)
  const { status: sessionStatus } = useSessionLifecycle()
  const isMobile = useIsMobile()

  const [name, setName] = useState('')
  const [weightText, setWeightText] = useState('')
  const [heightText, setHeightText] = useState('')
  const [fitnessGoal, setFitnessGoal] = useState<string | null>(null)
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    if (user) {
      setName(user.name || '')
      setWeightText(user.weight_kg.toString())
      setHeightText(user.height_cm ? user.height_cm.toString() : '')
      setFitnessGoal(user.fitness_goal || null)
    }
  }, [user])

  const handleSave = async () => {
    setSaveStatus('saving')
    setErrorMessage(null)
    const parsedWeight = parseFloat(weightText)
    if (isNaN(parsedWeight) || parsedWeight < 20 || parsedWeight > 300) {
      setErrorMessage('Weight must be between 20 and 300 kg.')
      setSaveStatus('error')
      return
    }
    const parsedHeight = heightText.trim() ? parseFloat(heightText) : null
    if (parsedHeight !== null && (isNaN(parsedHeight) || parsedHeight < 50 || parsedHeight > 300)) {
      setErrorMessage('Height must be between 50 and 300 cm.')
      setSaveStatus('error')
      return
    }
    try {
      const res = await fetch(`${API_BASE}/api/v1/user`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: DEFAULT_USER_ID, name: name.trim() || null, weight_kg: parsedWeight, height_cm: parsedHeight, fitness_goal: fitnessGoal }),
      })
      if (!res.ok) {
        const errorData = await res.json()
        throw new Error(errorData.detail?.message || 'Failed to update profile')
      }
      await queryClient.invalidateQueries({ queryKey: ['user', DEFAULT_USER_ID] })
      setSaveStatus('saved')
      setTimeout(() => setSaveStatus(s => s === 'saved' ? 'idle' : s), 2500)
    } catch (err: any) {
      setErrorMessage(err.message)
      setSaveStatus('error')
    }
  }

  const formatJoinDate = (iso: string) => {
    try { return new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }) } catch { return '--' }
  }

  const bmi = (() => {
    const w = parseFloat(weightText)
    const h = parseFloat(heightText)
    if (!isNaN(w) && !isNaN(h) && h > 0) return (w / ((h / 100) ** 2)).toFixed(1)
    return null
  })()

  const bmiLabel = bmi ? (parseFloat(bmi) < 18.5 ? 'Underweight' : parseFloat(bmi) < 25 ? 'Normal' : parseFloat(bmi) < 30 ? 'Overweight' : 'Obese') : null
  const bmiColor = bmi ? (parseFloat(bmi) < 18.5 ? 'text-[#3b82f6]' : parseFloat(bmi) < 25 ? 'text-[#06d6a0]' : parseFloat(bmi) < 30 ? 'text-amber-400' : 'text-rose-400') : ''

  if (isLoading) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center bg-[#0a0e1a]">
        <div className="w-8 h-8 border-2 border-[#06d6a0] border-t-transparent rounded-full animate-spin mb-4" />
        <span className="text-[#94a3b8] text-xs font-bold uppercase tracking-wider">Loading Profile...</span>
      </div>
    )
  }

  if (error || !user) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-[#0a0e1a]">
        <div className="bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs px-6 py-4 rounded-xl text-center max-w-sm animate-head-shake">
          <span className="font-bold block mb-2">Error loading profile</span>
          {error instanceof Error ? error.message : 'Unknown error'}
        </div>
      </div>
    )
  }

  const isSessionActive = sessionStatus === 'active'
  const selectedGoal = FITNESS_GOALS.find(g => g.value === fitnessGoal)

  return (
    <div className="min-h-screen w-full bg-[#0a0e1a] text-[#e8ecf1] font-sans overflow-y-auto">
      <div className="max-w-3xl mx-auto px-4 py-6 sm:py-8 md:px-8 md:py-10 space-y-6">

        {/* Header */}
        <div className="animate-fade-slide-up">
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[#e8ecf1] uppercase">Profile</h1>
          <p className="text-[#94a3b8] text-xs mt-1">Your identity and fitness configuration</p>
        </div>

        {/* Profile Card */}
        <div className="bg-[#111827]/50 border border-[#1e293b] rounded-2xl overflow-hidden animate-fade-slide-up" style={{ animationDelay: '100ms' }}>
          <div className={`bg-gradient-to-r from-[#06d6a0]/20 via-[#06d6a0]/10 to-transparent relative ${isMobile ? 'h-16' : 'h-20'}`}>
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(6,214,160,0.15),transparent_60%)]" />
          </div>

          <div className="px-4 sm:px-6 pb-6">
            <div className="flex items-end justify-between -mt-8 sm:-mt-10 mb-5">
              <div className={`${isMobile ? 'w-16 h-16' : 'w-20 h-20'} rounded-2xl bg-[#1e293b] border-4 border-[#0a0e1a] flex items-center justify-center shadow-xl overflow-hidden transition-all duration-300`}>
                {fitnessGoal && selectedGoal ? (
                  <div className={`${isMobile ? 'w-8 h-12' : 'w-10 h-16'} text-[#06d6a0] opacity-80`}>{selectedGoal.svg}</div>
                ) : (
                  <svg className={`${isMobile ? 'w-8 h-8' : 'w-10 h-10'} text-[#94a3b8]/60`} fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                  </svg>
                )}
              </div>
              {bmi && (
                <div className="flex flex-col items-end animate-scale-in" style={{ animationDelay: '300ms' }}>
                  <span className={`text-xl sm:text-2xl font-black ${bmiColor}`}>{bmi}</span>
                  <span className={`text-[10px] font-bold uppercase tracking-widest ${bmiColor}`}>BMI · {bmiLabel}</span>
                </div>
              )}
            </div>

            <div className="mb-1">
              <h2 className="text-lg sm:text-xl font-black text-[#e8ecf1]">{user.name || 'Anonymous User'}</h2>
              <div className="flex items-center gap-3 mt-1 flex-wrap">
                <span className="text-[10px] text-[#94a3b8]/60 font-mono">ID: {user.id.toString().padStart(4, '0')}</span>
                <span className="text-[#94a3b8]/40">·</span>
                <span className="text-[10px] text-[#94a3b8]/60 uppercase tracking-wider">Joined {formatJoinDate(user.created_at)}</span>
              </div>
            </div>

            <div className="flex gap-4 mt-4 pt-4 border-t border-[#1e293b] flex-wrap">
              {user.weight_kg && (
                <div>
                  <span className="text-xs font-black text-[#e8ecf1]">{user.weight_kg} <span className="text-[#94a3b8] font-normal">kg</span></span>
                  <p className="text-[10px] text-[#94a3b8]/60 uppercase tracking-wider">Weight</p>
                </div>
              )}
              {user.height_cm && (
                <div>
                  <span className="text-xs font-black text-[#e8ecf1]">{user.height_cm} <span className="text-[#94a3b8] font-normal">cm</span></span>
                  <p className="text-[10px] text-[#94a3b8]/60 uppercase tracking-wider">Height</p>
                </div>
              )}
              {user.fitness_goal && (
                <div>
                  <span className="text-xs font-black text-[#e8ecf1] capitalize">{user.fitness_goal.replace('_', ' ')}</span>
                  <p className="text-[10px] text-[#94a3b8]/60 uppercase tracking-wider">Goal</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Edit Form */}
        <div className="bg-[#111827]/40 border border-[#1e293b] rounded-2xl p-4 sm:p-6 space-y-6 animate-fade-slide-up" style={{ animationDelay: '200ms' }}>
          <h3 className="text-[10px] font-bold text-[#94a3b8] uppercase tracking-widest">Edit Profile</h3>

          {/* Name */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-[#94a3b8] uppercase tracking-widest">Display Name</label>
            <input
              type="text" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Alex"
              className="w-full bg-[#0a0e1a] border border-[#1e293b] rounded-xl px-4 py-3.5 text-sm font-medium text-[#e8ecf1] placeholder-[#94a3b8]/40 focus:outline-none focus:border-[#06d6a0]/60 focus:ring-1 focus:ring-[#06d6a0]/40 transition-all"
            />
          </div>

          {/* Weight + Height */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-[#94a3b8] uppercase tracking-widest flex items-center justify-between">
                <span>Weight (kg)</span>
                {isSessionActive && <span className="text-rose-500 text-[9px]">Locked</span>}
              </label>
              <input
                type="number" step="0.1" value={weightText} onChange={e => setWeightText(e.target.value)}
                disabled={isSessionActive} placeholder="e.g. 70"
                className={`w-full bg-[#0a0e1a] border rounded-xl px-4 py-3.5 text-sm font-medium text-[#e8ecf1] placeholder-[#94a3b8]/40 focus:outline-none transition-all ${
                  isSessionActive ? 'border-[#1e293b]/50 opacity-40 cursor-not-allowed' : 'border-[#1e293b] focus:border-[#06d6a0]/60 focus:ring-1 focus:ring-[#06d6a0]/40'
                }`}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-[#94a3b8] uppercase tracking-widest">Height (cm)</label>
              <input
                type="number" step="0.5" value={heightText} onChange={e => setHeightText(e.target.value)} placeholder="e.g. 175"
                className="w-full bg-[#0a0e1a] border border-[#1e293b] rounded-xl px-4 py-3.5 text-sm font-medium text-[#e8ecf1] placeholder-[#94a3b8]/40 focus:outline-none focus:border-[#06d6a0]/60 focus:ring-1 focus:ring-[#06d6a0]/40 transition-all"
              />
            </div>
          </div>

          {/* Fitness Goal */}
          <div className="space-y-3">
            <label className="text-[10px] font-bold text-[#94a3b8] uppercase tracking-widest">Fitness Goal</label>
            {isMobile ? (
              // Mobile: horizontal scroll carousel
              <div className="flex space-x-2 overflow-x-auto pb-2 -mx-4 px-4 snap-x snap-mandatory">
                {FITNESS_GOALS.map(goal => {
                  const active = fitnessGoal === goal.value
                  return (
                    <button
                      key={goal.value} type="button" onClick={() => setFitnessGoal(active ? null : goal.value)}
                      className={`flex flex-col items-center gap-1.5 rounded-xl p-3 border transition-all duration-200 group flex-shrink-0 snap-start min-w-[80px] ${
                        active ? 'border-[#06d6a0]/60 bg-[#06d6a0]/10 glow-cyan' : 'border-[#1e293b] bg-[#111827]/50 hover:border-[#1e293b]/80 hover:bg-[#1e293b]/50'
                      }`}
                    >
                      <div className={`w-8 h-14 transition-colors duration-200 ${active ? 'text-[#06d6a0]' : 'text-[#94a3b8]/60 group-hover:text-[#94a3b8]'}`}>{goal.svg}</div>
                      <span className={`text-[9px] font-bold uppercase tracking-wide leading-tight text-center transition-colors ${active ? 'text-[#06d6a0]' : 'text-[#94a3b8]/60 group-hover:text-[#94a3b8]'}`}>{goal.label}</span>
                    </button>
                  )
                })}
              </div>
            ) : (
              // Desktop: grid
              <div className="grid grid-cols-5 gap-2">
                {FITNESS_GOALS.map(goal => {
                  const active = fitnessGoal === goal.value
                  return (
                    <button
                      key={goal.value} type="button" onClick={() => setFitnessGoal(active ? null : goal.value)}
                      className={`flex flex-col items-center gap-1.5 rounded-xl p-2 border transition-all duration-200 group ${
                        active ? 'border-[#06d6a0]/60 bg-[#06d6a0]/10 glow-cyan' : 'border-[#1e293b] bg-[#111827]/50 hover:border-[#1e293b]/80 hover:bg-[#1e293b]/50 hover:scale-[1.02]'
                      }`}
                    >
                      <div className={`w-8 h-14 transition-colors duration-200 ${active ? 'text-[#06d6a0]' : 'text-[#94a3b8]/60 group-hover:text-[#94a3b8]'}`}>{goal.svg}</div>
                      <span className={`text-[9px] font-bold uppercase tracking-wide leading-tight text-center transition-colors ${active ? 'text-[#06d6a0]' : 'text-[#94a3b8]/60 group-hover:text-[#94a3b8]'}`}>{goal.label}</span>
                    </button>
                  )
                })}
              </div>
            )}
            {fitnessGoal && selectedGoal && <p className="text-[10px] text-[#94a3b8]">{selectedGoal.desc}</p>}
          </div>

          {/* Error */}
          {errorMessage && (
            <div className="bg-rose-500/10 border border-rose-500/20 px-4 py-3 rounded-xl flex items-start gap-2.5 animate-head-shake">
              <svg className="w-4 h-4 text-rose-500 mt-0.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="text-xs text-rose-400 font-medium">{errorMessage}</span>
            </div>
          )}

          {/* Save Button */}
          <div className="flex justify-end pt-2">
            <button
              onClick={handleSave} disabled={saveStatus === 'saving' || isSessionActive}
              className={`px-7 py-3.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all duration-300 flex items-center gap-2 ${
                saveStatus === 'saved'
                  ? 'bg-[#06d6a0]/10 text-[#06d6a0] border border-[#06d6a0]/20'
                  : 'bg-[#06d6a0] hover:bg-[#05c492] text-[#0a0e1a] shadow-[0_8px_24px_rgba(6,214,160,0.2)] hover:shadow-[0_10px_28px_rgba(6,214,160,0.3)] hover:scale-[1.02] active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none'
              }`}
            >
              {saveStatus === 'saving' ? (
                <><div className="w-3.5 h-3.5 border-2 border-[#0a0e1a] border-t-transparent rounded-full animate-spin" /><span>Saving...</span></>
              ) : saveStatus === 'saved' ? (
                <><svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg><span>Saved</span></>
              ) : (
                <span>Save Changes</span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
