import { useState, useRef, useEffect, useCallback } from 'react'
import { CompatibilityWarningScreen } from './components/CompatibilityWarningScreen'
import { ProfileSetupScreen } from './components/ProfileSetupScreen'
import { SessionView } from './components/SessionView'
import { SessionSummaryView } from './components/SessionSummaryView'
import { ProgressDashboard } from './components/ProgressDashboard'
import { HistoryView } from './components/HistoryView'
import { ProfileView } from './components/ProfileView'
import { BottomTabBar } from './components/BottomTabBar'
import { useUserProfile } from './lib/queryClient'
import { useSessionLifecycle } from './hooks/useSessionLifecycle'

const DEFAULT_USER_ID = 1

export default function App() {
  // 1. Browser Compatibility Check
  const hasGetUserMedia = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)
  const hasWebSocket = 'WebSocket' in window
  const isBrowserSupported = hasGetUserMedia && hasWebSocket

  if (!isBrowserSupported) {
    return <CompatibilityWarningScreen />
  }

  // 2. User Profile Setup Check
  const { data: userProfile, isLoading: isProfileLoading, error: profileError } = useUserProfile(DEFAULT_USER_ID)

  // 3. Session Lifecycle State
  const { status: sessionStatus, sessionId, resetSession } = useSessionLifecycle()

  // Tabbed Navigation State
  const [activeTab, setActiveTab] = useState<'session' | 'progress' | 'history' | 'profile'>('session')

  // ── Page Transition State ──────────────────────────────
  const [displayTab, setDisplayTab] = useState(activeTab)
  const [isTransitioning, setIsTransitioning] = useState(false)
  const prevTabRef = useRef(activeTab)

  useEffect(() => {
    if (activeTab !== prevTabRef.current) {
      setIsTransitioning(true)
      const timer = setTimeout(() => {
        prevTabRef.current = activeTab
        setDisplayTab(activeTab)
        setIsTransitioning(false)
      }, 100)
      return () => clearTimeout(timer)
    }
  }, [activeTab])

  const handleTabChange = useCallback((tab: string) => {
    setActiveTab(tab as typeof activeTab)
  }, [])

  // Render logic for loading and profile setup
  if (isProfileLoading) {
    return (
      <div className="min-h-screen w-full bg-[#0a0e1a] flex flex-col items-center justify-center p-8">
        <div className="w-10 h-10 border-2 border-[#06d6a0] border-t-transparent rounded-full animate-spin mb-4" />
        <span className="text-[#94a3b8] text-xs font-bold uppercase tracking-wider">Initializing Burn-Ex...</span>
      </div>
    )
  }

  if (profileError || !userProfile) {
    return <ProfileSetupScreen onProfileSaved={() => window.location.reload()} />
  }

  // 4. Session State Routing
  if (sessionStatus === 'active') {
    return <SessionView />
  }

  if (sessionStatus === 'ended' || sessionStatus === 'interrupted') {
    return (
      <SessionSummaryView
        sessionId={sessionId!}
        onClose={() => {
          resetSession()
        }}
      />
    )
  }

  // 5. Main Application Tabbed Viewport (Idle State)
  return (
    <div className="min-h-screen w-full bg-[#0a0e1a] flex flex-col md:flex-row font-sans selection:bg-[#06d6a0] selection:text-black">

      {/* Sidebar Navigation (Desktop only) */}
      <nav className="hidden md:flex w-64 bg-[#111827]/50 border-r border-[#1e293b] flex-col justify-between p-6 shrink-0 relative z-20">

        {/* Logo Area */}
        <div className="flex items-center space-x-3 mb-8">
          <div className="w-10 h-10 bg-[#06d6a0]/10 border border-[#06d6a0]/20 rounded-xl flex items-center justify-center glow-cyan">
            <svg className="w-6 h-6 text-[#06d6a0]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <div className="flex flex-col">
            <h1 className="text-xl font-black text-[#e8ecf1] tracking-tight uppercase">Burn-Ex</h1>
            <span className="text-[9px] font-bold text-[#94a3b8] tracking-widest uppercase">Analytics</span>
          </div>
        </div>

        {/* Tab Links */}
        <div className="flex flex-col space-y-2 mb-auto">

          {([
            { id: 'session' as const, label: 'New Session', icon: <><path strokeLinecap="round" strokeLinejoin="round" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" /><path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></> },
            { id: 'progress' as const, label: 'Analytics', icon: <path strokeLinecap="round" strokeLinejoin="round" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" /> },
            { id: 'history' as const, label: 'Log History', icon: <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /> },
            { id: 'profile' as const, label: 'Profile Config', icon: <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /> },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center px-4 py-3 rounded-xl transition-all duration-300 relative ${
                activeTab === tab.id
                  ? 'bg-[#06d6a0]/10 text-[#06d6a0] border border-[#06d6a0]/20 font-bold'
                  : 'text-[#94a3b8] hover:bg-[#1e293b] hover:text-[#e8ecf1] font-semibold'
              }`}
            >
              <svg className="w-5 h-5 mr-3 opacity-80" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                {tab.icon}
              </svg>
              <span className="text-xs uppercase tracking-wider">{tab.label}</span>
              {activeTab === tab.id && (
                <div
                  className="absolute right-0 top-1/2 -translate-y-1/2 w-1 h-6 rounded-full transition-all duration-300"
                  style={{ background: '#06d6a0', boxShadow: '0 0 8px rgba(6,214,160,0.5)' }}
                />
              )}
            </button>
          ))}
        </div>
      </nav>

      {/* Main Tabbed Viewport Content */}
      <main className="flex-1 relative overflow-y-auto pb-20 md:pb-0">
        <div className={`absolute inset-0 transition-all duration-100 ${isTransitioning ? 'opacity-0 scale-[0.98]' : 'opacity-100 scale-100'}`}>
          <div className={!isTransitioning ? 'animate-fade-slide-up' : 'opacity-0'}>
            {displayTab === 'session' && (
              <div className="p-4 md:p-8 pb-0">
                <SessionView />
              </div>
            )}
            {displayTab === 'progress' && (
              <ProgressDashboard />
            )}
            {displayTab === 'history' && (
              <HistoryView />
            )}
            {displayTab === 'profile' && (
              <ProfileView />
            )}
          </div>
        </div>
      </main>

      {/* Bottom Tab Bar (Mobile only) */}
      <BottomTabBar activeTab={activeTab} onTabChange={handleTabChange} />
    </div>
  )
}
