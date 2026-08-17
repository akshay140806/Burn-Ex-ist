import React, { useEffect, useRef, useState } from 'react'
import { useSessionLifecycle } from '../hooks/useSessionLifecycle'
import { CameraCanvas } from './CameraCanvas'
import { FeedbackPanel } from './FeedbackPanel'
import { WarningBanner } from './WarningBanner'

export const SessionView: React.FC = () => {
  const {
    status,
    sessionId,
    poseSession,
    startSession,
    endSession,
    error: lifecycleError,
  } = useSessionLifecycle()

  const { state: poseState } = poseSession

  const [isCameraLoading, setIsCameraLoading] = useState<boolean>(false)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0)
  const [isPortrait, setIsPortrait] = useState(true)
  const [timerPulse, setTimerPulse] = useState(false)

  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const offscreenCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const animationFrameIdRef = useRef<number | null>(null)
  const lastFrameTimeRef = useRef<number>(0)
  const timerIntervalRef = useRef<any>(null)

  // ── Orientation Detection ──────────────────────────────
  useEffect(() => {
    const mq = window.matchMedia('(orientation: portrait)')
    setIsPortrait(mq.matches)
    const handler = (e: MediaQueryListEvent) => setIsPortrait(e.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])

  // ── Timer ──────────────────────────────────────────────
  useEffect(() => {
    if (status === 'active') {
      setElapsedSeconds(0)
      timerIntervalRef.current = setInterval(() => {
        setElapsedSeconds(prev => prev + 1)
        setTimerPulse(true)
        setTimeout(() => setTimerPulse(false), 150)
      }, 1000)
    } else {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current)
        timerIntervalRef.current = null
      }
    }
    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current)
    }
  }, [status])

  const formatTime = (secs: number): string => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0')
    const s = (secs % 60).toString().padStart(2, '0')
    return `${m}:${s}`
  }

  // ── Camera ─────────────────────────────────────────────
  const startCamera = async () => {
    setCameraError(null)
    setIsCameraLoading(true)
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop())
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 15 } },
        audio: false,
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        videoRef.current.onloadedmetadata = () => {
          videoRef.current?.play().catch(err => console.error('[SessionView] Video play error:', err))
        }
      }
    } catch (err) {
      console.error('[SessionView] Webcam access failed:', err)
      setCameraError('Failed to access webcam. Please check permissions and try again.')
    } finally {
      setIsCameraLoading(false)
    }
  }

  const stopCamera = () => {
    if (streamRef.current) { streamRef.current.getTracks().forEach(track => track.stop()); streamRef.current = null }
    if (videoRef.current) videoRef.current.srcObject = null
  }

  useEffect(() => {
    if (status === 'active') startCamera()
    else stopCamera()
    return () => stopCamera()
  }, [status])

  // ── Frame Processing Loop ──────────────────────────────
  useEffect(() => {
    if (status !== 'active' || !poseState.connected) {
      if (animationFrameIdRef.current) { cancelAnimationFrame(animationFrameIdRef.current); animationFrameIdRef.current = null }
      return
    }
    if (!offscreenCanvasRef.current) offscreenCanvasRef.current = document.createElement('canvas')
    const canvas = offscreenCanvasRef.current
    const ctx = canvas.getContext('2d')

    const captureLoop = (timestamp: number) => {
      const video = videoRef.current
      if (video && video.readyState >= 2 && ctx) {
        const delta = timestamp - lastFrameTimeRef.current
        if (delta >= 1000 / 15) {
          lastFrameTimeRef.current = timestamp
          canvas.width = video.videoWidth || 640
          canvas.height = video.videoHeight || 480
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
          const dataUrl = canvas.toDataURL('image/jpeg', 0.6)
          const base64 = dataUrl.split(',')[1]
          if (base64) {
            poseSession.sendFrameBase64(base64, performance.now())
          }
        }
      }
      animationFrameIdRef.current = requestAnimationFrame(captureLoop)
    }
    lastFrameTimeRef.current = performance.now()
    animationFrameIdRef.current = requestAnimationFrame(captureLoop)
    return () => { if (animationFrameIdRef.current) { cancelAnimationFrame(animationFrameIdRef.current); animationFrameIdRef.current = null } }
  }, [status, poseState.connected])

  const handleStartWorkout = async () => { await startSession(1) }
  const handleEndWorkout = async () => { await endSession() }

  const canvasWidth = 640
  const canvasHeight = 480

  // ── PORTRAIT MODE ──────────────────────────────────────
  if (isPortrait && status === 'active') {
    return (
      <div className="min-h-screen w-full bg-[#0a0e1a] text-[#e8ecf1] flex flex-col font-sans selection:bg-[#06d6a0] selection:text-black">

        {/* Camera Feed — Top 55% */}
        <div className="relative h-[55vh] w-full bg-[#111827]/60 border-b border-[#1e293b] overflow-hidden animate-scale-in">
          <video ref={videoRef} className="w-full h-full object-cover scale-x-[-1]" playsInline muted />
          <WarningBanner warning={poseState.warning} />
          {poseState.connected && (
            <CameraCanvas landmarks={poseState.landmarks} videoRef={videoRef} width={canvasWidth} height={canvasHeight} />
          )}

          {/* Floating Status Bar */}
          <div className="absolute top-3 left-3 right-3 flex items-center justify-between glass px-3 py-2 z-20">
            <div className="flex items-center space-x-2">
              <div className={`w-2 h-2 rounded-full ${poseState.connected ? 'bg-[#06d6a0] animate-pulse' : 'bg-rose-500'}`} />
              <span className="text-[10px] font-mono font-bold text-[#94a3b8] uppercase">
                {poseState.connected ? 'Live' : 'Offline'}
              </span>
            </div>
            <div className={`font-mono font-black text-[#06d6a0] text-sm transition-transform duration-150 ${timerPulse ? 'scale-105' : 'scale-100'}`}>
              {formatTime(elapsedSeconds)}
            </div>
            <span className="text-[10px] font-mono text-[#94a3b8]">
              {poseState.connected ? `${poseSession.lastMessage?.latency_ms ?? '--'}ms` : ''}
            </span>
          </div>

          {isCameraLoading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0a0e1a]/90 z-30">
              <div className="w-10 h-10 border-2 border-[#06d6a0] border-t-transparent rounded-full animate-spin mb-3 glow-cyan" />
              <span className="text-xs text-[#06d6a0] font-bold uppercase tracking-wider animate-fade-slide-up" style={{ animationDelay: '200ms' }}>Accessing webcam...</span>
            </div>
          )}

          {cameraError && (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 bg-[#0a0e1a] z-30">
              <div className="text-rose-400 text-xs font-bold bg-rose-500/10 px-4 py-3 border border-rose-500/20 rounded-xl max-w-sm mb-4 animate-head-shake">
                {cameraError}
              </div>
              <button onClick={startCamera} className="px-4 py-2 bg-[#1e293b] hover:bg-[#1a2332] text-[#e8ecf1] rounded-xl text-xs font-bold uppercase tracking-wider transition-all hover:scale-105 active:scale-95 animate-bounce-scale" style={{ animationDelay: '200ms' }}>
                Retry Connection
              </button>
            </div>
          )}
        </div>

        {/* HUD Panel — Below Camera */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4" style={{ animation: 'slideUp 0.5s ease-out' }}>
          <style>{`@keyframes slideUp { from { opacity:0; transform:translateY(30px); } to { opacity:1; transform:translateY(0); } }`}</style>

          {lifecycleError && (
            <div className="bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs px-4 py-3 rounded-xl animate-head-shake">
              <span className="font-bold">Error:</span> {lifecycleError === 'WEIGHT_REQUIRED' ? 'A profile setup is required.' : `Failed: ${lifecycleError}`}
            </div>
          )}

          <FeedbackPanel
            exercise={poseState.exercise}
            confidence={poseSession.lastMessage?._confidence ?? 0}
            repCount={poseState.repCount}
            setNumber={poseState.setNumber}
            caloriesRunning={poseState.caloriesRunning}
            formScore={poseState.formScore}
            corrections={poseState.corrections}
            warning={poseState.warning}
          />

          <button
            onClick={handleEndWorkout}
            className="w-full py-4 bg-rose-500/10 border border-rose-500/20 hover:bg-rose-500 hover:text-white text-rose-400 font-extrabold text-sm uppercase tracking-widest rounded-xl transition-all duration-300 active:scale-95"
          >
            End Workout
          </button>
        </div>
      </div>
    )
  }

  // ── LANDSCAPE / DESKTOP MODE ───────────────────────────
  return (
    <div className="min-h-screen w-full bg-[#0a0e1a] text-[#e8ecf1] flex flex-col items-center p-4 md:p-8 font-sans selection:bg-[#06d6a0] selection:text-black">

      {/* Session Title Header */}
      <div className="w-full max-w-6xl flex flex-col md:flex-row items-start md:items-center justify-between border-b border-[#1e293b] pb-4 mb-6 gap-4">
        <div className="animate-fade-slide-up">
          <h1 className="text-2xl md:text-3xl font-black tracking-tight text-[#e8ecf1] uppercase">
            Workout Session
          </h1>
          <p className="text-[#94a3b8] text-xs mt-1">
            Real-time posture tracking and biomechanics calibration.
          </p>
        </div>

        {status === 'active' && (
          <div className="flex items-center space-x-4 bg-[#111827] border border-[#1e293b] px-4 py-2 rounded-xl animate-fade-slide-up" style={{ animationDelay: '100ms' }}>
            <div className="flex flex-col">
              <span className="text-[10px] font-bold tracking-widest text-[#94a3b8] uppercase">Time</span>
              <span className={`text-lg font-mono font-black text-[#06d6a0] transition-transform duration-150 ${timerPulse ? 'scale-105' : ''}`}>
                {formatTime(elapsedSeconds)}
              </span>
            </div>
            <div className="h-6 w-[1px] bg-[#1e293b]" />
            <div className="flex flex-col">
              <span className="text-[10px] font-bold tracking-widest text-[#94a3b8] uppercase">Latency</span>
              <span className="text-xs font-mono font-bold text-[#3b82f6] mt-1">
                {poseState.connected ? `${poseSession.lastMessage?.latency_ms ?? '--'} ms` : 'Disconnected'}
              </span>
            </div>
          </div>
        )}
      </div>

      {lifecycleError && (
        <div className="w-full max-w-6xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs px-4 py-3 rounded-xl mb-6 animate-head-shake">
          <span className="font-bold">Error:</span> {lifecycleError === 'WEIGHT_REQUIRED' ? 'Profile setup required.' : `Failed: ${lifecycleError}`}
        </div>
      )}

      {/* Main Grid View */}
      <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-5 gap-6">

        {/* Left Column: Video Feed */}
        <div className="lg:col-span-3 flex flex-col gap-4">
          <div className={`relative aspect-video w-full bg-[#111827]/60 border border-[#1e293b] rounded-2xl overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.5)] transition-all duration-500 ${status === 'active' ? 'animate-scale-in' : ''}`}>

            {status === 'active' && (
              <video ref={videoRef} className="w-full h-full object-cover scale-x-[-1]" playsInline muted />
            )}

            <WarningBanner warning={poseState.warning} />

            {status === 'active' && poseState.connected && (
              <CameraCanvas landmarks={poseState.landmarks} videoRef={videoRef} width={canvasWidth} height={canvasHeight} />
            )}

            {status !== 'active' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-8 bg-[#0a0e1a]/80 backdrop-blur-sm text-center">
                <div className="w-16 h-16 bg-[#111827] border border-[#1e293b] rounded-full flex items-center justify-center mb-4 animate-float">
                  <svg className="w-8 h-8 text-[#94a3b8]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                </div>
                <h2 className="text-lg font-bold text-[#e8ecf1] mb-2 uppercase">Camera Feed Inactive</h2>
                <p className="text-[#94a3b8] text-xs max-w-sm">Start a workout to initialize real-time biomechanics tracking.</p>
              </div>
            )}

            {isCameraLoading && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0a0e1a]/90 z-10">
                <div className="w-8 h-8 border-2 border-[#06d6a0] border-t-transparent rounded-full animate-spin mb-4 glow-cyan" />
                <span className="text-xs text-[#06d6a0] font-bold uppercase tracking-wider animate-fade-slide-up" style={{ animationDelay: '200ms' }}>Accessing webcam...</span>
              </div>
            )}

            {cameraError && (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-6 bg-[#0a0e1a] z-10">
                <div className="text-rose-400 text-xs font-bold bg-rose-500/10 px-4 py-3 border border-rose-500/20 rounded-xl max-w-sm mb-4 animate-head-shake">
                  {cameraError}
                </div>
                <button onClick={startCamera} className="px-4 py-2 bg-[#1e293b] hover:bg-[#1a2332] text-[#e8ecf1] rounded-xl text-xs font-bold uppercase tracking-wider transition-all hover:scale-105 active:scale-95">
                  Retry Connection
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: HUD and Controls */}
        <div className="lg:col-span-2 flex flex-col gap-6">

          {status !== 'active' ? (
            <div className="w-full bg-[#111827]/40 border border-[#1e293b] rounded-2xl p-6 relative overflow-hidden animate-fade-slide-up">
              <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-[#06d6a0]/5 to-transparent rounded-full blur-2xl pointer-events-none" />

              <h2 className="text-sm font-extrabold text-[#94a3b8] uppercase tracking-widest border-b border-[#1e293b] pb-3 mb-4">
                Ready to Begin
              </h2>

              <p className="text-[#94a3b8] text-xs leading-relaxed mb-6">
                Automated exercise classification. The local neural network will classify exercises (Squats, Push-Ups, Lunges, Bicep Curls, Shoulder Presses, Planks) and display corrective cues in real-time.
              </p>

              <button
                onClick={handleStartWorkout}
                className="w-full py-4 bg-[#06d6a0] hover:bg-[#05c492] text-[#0a0e1a] font-black text-sm uppercase tracking-widest rounded-xl transition-all duration-300 shadow-[0_10px_35px_rgba(6,214,160,0.25)] hover:shadow-[0_12px_40px_rgba(6,214,160,0.35)] flex items-center justify-center space-x-2 animate-pulse-glow hover:scale-[1.03] active:scale-[0.97]"
              >
                <span>Start Workout Session</span>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13 5l7 7-7 7M5 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-4 animate-fade-slide-up" style={{ animationDelay: '200ms' }}>
              <FeedbackPanel
                exercise={poseState.exercise}
                confidence={poseSession.lastMessage?._confidence ?? 0}
                repCount={poseState.repCount}
                setNumber={poseState.setNumber}
                caloriesRunning={poseState.caloriesRunning}
                formScore={poseState.formScore}
                corrections={poseState.corrections}
                warning={poseState.warning}
              />

              <button
                onClick={handleEndWorkout}
                className="w-full py-4 bg-rose-500/10 border border-rose-500/20 hover:bg-rose-500 hover:text-white text-rose-400 font-extrabold text-sm uppercase tracking-widest rounded-xl transition-all duration-300 hover:scale-[1.03] active:scale-[0.97]"
              >
                <span>End Workout Session</span>
              </button>
            </div>
          )}

          {status === 'active' && (
            <div className="bg-[#0a0e1a] border border-[#1e293b] rounded-2xl p-4 flex justify-between items-center text-[10px] font-mono text-[#94a3b8] uppercase animate-fade-slide-up" style={{ animationDelay: '300ms' }}>
              <div className="flex items-center space-x-1.5">
                <span className={`w-1.5 h-1.5 rounded-full ${poseState.connected ? 'bg-[#06d6a0] animate-pulse' : 'bg-rose-500'}`} />
                <span>Socket: {poseState.connected ? 'Connected' : 'Disconnected'}</span>
              </div>
              <span>Session: {sessionId?.slice(0, 8)}...</span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
