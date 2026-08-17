import React, { useEffect, useRef } from 'react'
import { Landmark } from '../hooks/usePoseSession'

interface CameraCanvasProps {
  landmarks: Landmark[]
  videoRef: React.RefObject<HTMLVideoElement | null>
  width: number
  height: number
}

// MediaPipe Pose connection map
const POSE_CONNECTIONS: [number, number][] = [
  [11, 12], [11, 23], [12, 24], [23, 24],
  [11, 13], [13, 15], [15, 17], [15, 19], [15, 21], [17, 19],
  [12, 14], [14, 16], [16, 18], [16, 20], [16, 22], [18, 20],
  [23, 25], [25, 27], [27, 29], [29, 31], [27, 31],
  [24, 26], [26, 28], [28, 30], [30, 32], [28, 32],
]

// Angle triplets for form visualization: [pointA, vertex, pointB]
const ANGLE_TRIPLETS: [number, number, number][] = [
  [11, 13, 15], // Left elbow
  [12, 14, 16], // Right elbow
  [13, 15, 17], // Left wrist
  [14, 16, 18], // Right wrist
  [11, 23, 25], // Left hip
  [12, 24, 26], // Right hip
  [23, 25, 27], // Left knee
  [24, 26, 28], // Right knee
]

// Trail history size
const TRAIL_SIZE = 3

function calculateAngle(a: { x: number; y: number }, b: { x: number; y: number }, c: { x: number; y: number }): number {
  const radians = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x)
  let degrees = Math.abs((radians * 180) / Math.PI)
  if (degrees > 180) degrees = 360 - degrees
  return degrees
}

function getAngleColor(degrees: number): string {
  // Good range: 60-120 degrees
  if (degrees >= 60 && degrees <= 120) return 'rgba(6,214,160,0.8)' // cyan
  if (degrees >= 40 && degrees <= 140) return 'rgba(251,191,36,0.8)' // amber
  return 'rgba(244,63,94,0.8)' // rose
}

const CORE_JOINTS = [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28]

export const CameraCanvas: React.FC<CameraCanvasProps> = ({ landmarks, videoRef, width, height }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const trailRef = useRef<Landmark[][]>([])

  useEffect(() => {
    if (videoRef.current) {}
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.clearRect(0, 0, width, height)
    if (!landmarks || landmarks.length === 0) return

    // Update trail history
    trailRef.current.push([...landmarks])
    if (trailRef.current.length > TRAIL_SIZE) trailRef.current.shift()

    // Timestamp for pulsing effect
    const now = performance.now()
    const pulsePhase = (Math.sin(now / 1000 * Math.PI) + 1) / 2 // 0 to 1, 2s cycle

    // ── Draw Trail Effect ─────────────────────────────────
    trailRef.current.forEach((frame, frameIdx) => {
      const opacity = frameIdx === trailRef.current.length - 1 ? 0 : [0.03, 0.08, 0.15][frameIdx] || 0.03
      frame.forEach((lm) => {
        if (lm.visibility < 0.5) return
        const cx = lm.x * width
        const cy = lm.y * height
        ctx.beginPath()
        ctx.arc(cx, cy, 4, 0, 2 * Math.PI)
        ctx.fillStyle = `rgba(6,214,160,${opacity})`
        ctx.fill()
      })
    })

    // ── Draw Skeleton Connections ─────────────────────────
    ctx.lineWidth = 3.5

    POSE_CONNECTIONS.forEach(([startIdx, endIdx]) => {
      const startLm = landmarks.find(lm => lm.id === startIdx)
      const endLm = landmarks.find(lm => lm.id === endIdx)

      if (startLm && endLm && startLm.visibility >= 0.5 && endLm.visibility >= 0.5) {
        const avgVisibility = (startLm.visibility + endLm.visibility) / 2
        const alpha = avgVisibility > 0.8 ? 0.9 : 0.5

        ctx.beginPath()
        ctx.shadowBlur = 8
        ctx.shadowColor = `rgba(6,214,160,${alpha * 0.6})`
        ctx.strokeStyle = `rgba(6,214,160,${alpha})`

        ctx.moveTo(startLm.x * width, startLm.y * height)
        ctx.lineTo(endLm.x * width, endLm.y * height)
        ctx.stroke()
      }
    })

    ctx.shadowBlur = 0

    // ── Draw Landmark Dots ────────────────────────────────
    landmarks.forEach((lm) => {
      if (lm.visibility < 0.5) return
      const cx = lm.x * width
      const cy = lm.y * height
      const isCoreJoint = CORE_JOINTS.includes(lm.id)

      ctx.beginPath()
      if (isCoreJoint) {
        const pulseScale = 1 + pulsePhase * 0.3
        const radius = 7 * pulseScale
        ctx.arc(cx, cy, radius, 0, 2 * Math.PI)
        ctx.fillStyle = '#06d6a0'
        ctx.shadowBlur = 15
        ctx.shadowColor = 'rgba(6,214,160,0.6)'
      } else {
        ctx.arc(cx, cy, 3, 0, 2 * Math.PI)
        ctx.fillStyle = '#3b82f6'
        ctx.shadowBlur = 8
        ctx.shadowColor = 'rgba(59,130,246,0.4)'
      }
      ctx.fill()
    })

    ctx.shadowBlur = 0

    // ── Draw Center Body Highlight (Nose - landmark 0) ────
    const nose = landmarks.find(lm => lm.id === 0)
    if (nose && nose.visibility >= 0.5) {
      const nx = nose.x * width
      const ny = nose.y * height
      ctx.beginPath()
      ctx.arc(nx, ny, 9, 0, 2 * Math.PI)
      ctx.fillStyle = 'rgba(6,214,160,0.9)'
      ctx.shadowBlur = 20
      ctx.shadowColor = 'rgba(6,214,160,0.7)'
      ctx.fill()
      ctx.shadowBlur = 0

      // Inner dot
      ctx.beginPath()
      ctx.arc(nx, ny, 4, 0, 2 * Math.PI)
      ctx.fillStyle = '#e8ecf1'
      ctx.fill()
    }

    // ── Draw Angle Arcs ──────────────────────────────────
    ANGLE_TRIPLETS.forEach(([aId, vId, bId]) => {
      const aLm = landmarks.find(l => l.id === aId)
      const vLm = landmarks.find(l => l.id === vId)
      const bLm = landmarks.find(l => l.id === bId)

      if (!aLm || !vLm || !bLm) return
      if (aLm.visibility < 0.5 || vLm.visibility < 0.5 || bLm.visibility < 0.5) return

      const angle = calculateAngle(
        { x: aLm.x, y: aLm.y },
        { x: vLm.x, y: vLm.y },
        { x: bLm.x, y: bLm.y }
      )

      const vx = vLm.x * width
      const vy = vLm.y * height
      const arcRadius = 15
      const color = getAngleColor(angle)

      // Calculate start and end angles for the arc
      const startAngle = Math.atan2((aLm.y - vLm.y) * height, (aLm.x - vLm.x) * width)
      const endAngle = Math.atan2((bLm.y - vLm.y) * height, (bLm.x - vLm.x) * width)

      ctx.beginPath()
      ctx.arc(vx, vy, arcRadius, startAngle, endAngle, false)
      ctx.strokeStyle = color
      ctx.lineWidth = 2.5
      ctx.shadowBlur = 6
      ctx.shadowColor = color
      ctx.stroke()
      ctx.shadowBlur = 0

      // Draw angle text
      ctx.fillStyle = color
      ctx.font = 'bold 9px monospace'
      ctx.textAlign = 'center'
      const textX = vx + Math.cos((startAngle + endAngle) / 2) * (arcRadius + 12)
      const textY = vy + Math.sin((startAngle + endAngle) / 2) * (arcRadius + 12)
      ctx.fillText(`${Math.round(angle)}°`, textX, textY)
    })

  }, [landmarks, width, height])

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className="absolute top-0 left-0 w-full h-full pointer-events-none z-10 scale-x-[-1]"
      style={{ mixBlendMode: 'screen' }}
    />
  )
}
