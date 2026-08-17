import React, { useState, useEffect } from 'react'

interface BottomTabBarProps {
  activeTab: 'session' | 'progress' | 'history' | 'profile'
  onTabChange: (tab: string) => void
}

const tabs = [
  {
    id: 'session' as const,
    label: 'Workout',
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
  {
    id: 'progress' as const,
    label: 'Analytics',
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
      </svg>
    ),
  },
  {
    id: 'history' as const,
    label: 'History',
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
  {
    id: 'profile' as const,
    label: 'Profile',
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
      </svg>
    ),
  },
]

export const BottomTabBar: React.FC<BottomTabBarProps> = ({ activeTab, onTabChange }) => {
  const [bouncingTab, setBouncingTab] = useState<string | null>(null)

  useEffect(() => {
    setBouncingTab(activeTab)
    const timer = setTimeout(() => setBouncingTab(null), 350)
    return () => clearTimeout(timer)
  }, [activeTab])

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 backdrop-blur-md bg-slate-950/80 border-t border-slate-800 safe-bottom">
      <div className="flex items-center justify-around px-2 py-2">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id
          const isBouncing = bouncingTab === tab.id

          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className="flex flex-col items-center gap-1 px-3 py-1.5 rounded-xl transition-all duration-200 relative min-w-[64px]"
            >
              <div
                className={`transition-transform duration-300 ${
                  isActive ? 'text-[#06d6a0] scale-110' : 'text-slate-500 scale-100'
                } ${isBouncing ? 'animate-bounce-scale' : ''}`}
              >
                {tab.icon}
              </div>

              <span
                className={`text-[10px] font-semibold uppercase tracking-wider transition-colors duration-200 ${
                  isActive ? 'text-[#06d6a0]' : 'text-slate-500'
                }`}
              >
                {tab.label}
              </span>

              {isActive && (
                <div
                  className="absolute -bottom-2 w-8 h-[3px] rounded-full"
                  style={{
                    background: '#06d6a0',
                    boxShadow: '0 0 8px rgba(6,214,160,0.5)',
                  }}
                />
              )}
            </button>
          )
        })}
      </div>
    </nav>
  )
}
