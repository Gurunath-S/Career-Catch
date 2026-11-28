'use client'

import React, { useEffect, useRef } from 'react'

interface ConfettiPiece {
  x: number
  y: number
  w: number
  h: number
  color: string
  shape: 'rect' | 'circle' | 'strip'
  vx: number
  vy: number
  rotation: number
  vRotation: number
  tilt: number
  vTilt: number
  wobble: number
  wobbleSpeed: number
  opacity: number
}

const CELEBRATION_COLORS = [
  '#2563EB', // Blue
  '#0056D2', // Brand Royal Blue
  '#10B981', // Emerald Green
  '#059669', // Mint Teal
  '#F59E0B', // Amber Gold
  '#EC4899', // Pink
  '#8B5CF6', // Purple
  '#06B6D4', // Cyan
  '#EF4444', // Red
  '#F97316', // Coral Orange
]

export default function CelebrationPopper() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let animationFrameId: number
    let width = (canvas.width = window.innerWidth)
    let height = (canvas.height = window.innerHeight)

    const handleResize = () => {
      if (!canvas) return
      width = canvas.width = window.innerWidth
      height = canvas.height = window.innerHeight
    }
    window.addEventListener('resize', handleResize)

    // Generate 160 realistic confetti pieces with free-style falling motion
    const piecesCount = 160
    const pieces: ConfettiPiece[] = []

    for (let i = 0; i < piecesCount; i++) {
      const isStrip = Math.random() > 0.45
      const isCircle = !isStrip && Math.random() > 0.6
      const shape: 'rect' | 'circle' | 'strip' = isStrip ? 'strip' : isCircle ? 'circle' : 'rect'

      pieces.push({
        x: Math.random() * width,
        y: Math.random() * -height * 1.2 - 20, // Staggered drop from above viewport
        w: isStrip ? 14 + Math.random() * 8 : isCircle ? 6 + Math.random() * 4 : 8 + Math.random() * 8,
        h: isStrip ? 5 + Math.random() * 3 : isCircle ? 6 + Math.random() * 4 : 8 + Math.random() * 6,
        color: CELEBRATION_COLORS[Math.floor(Math.random() * CELEBRATION_COLORS.length)],
        shape,
        vx: (Math.random() - 0.5) * 2.2, // Gentle horizontal drift
        vy: 2.2 + Math.random() * 3.5, // Free-style falling speed
        rotation: Math.random() * Math.PI * 2,
        vRotation: (Math.random() - 0.5) * 0.12,
        tilt: Math.random() * Math.PI * 2,
        vTilt: 0.05 + Math.random() * 0.08,
        wobble: Math.random() * Math.PI * 2,
        wobbleSpeed: 0.04 + Math.random() * 0.06,
        opacity: 0.95 + Math.random() * 0.05,
      })
    }

    let startTime = Date.now()

    const render = () => {
      ctx.clearRect(0, 0, width, height)
      const elapsed = (Date.now() - startTime) / 1000

      pieces.forEach((p) => {
        p.wobble += p.wobbleSpeed
        p.tilt += p.vTilt
        p.rotation += p.vRotation

        // Free-style natural flutter & wind sway
        p.x += p.vx + Math.sin(p.wobble) * 1.8
        p.y += p.vy

        // Simulated 3D tumbling paper illusion
        const cosTilt = Math.cos(p.tilt)
        const sinTilt = Math.sin(p.rotation)

        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(p.rotation)
        ctx.scale(1, cosTilt) // 3D flip effect as paper spins in air
        ctx.globalAlpha = p.opacity

        ctx.fillStyle = p.color

        if (p.shape === 'circle') {
          ctx.beginPath()
          ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2)
          ctx.fill()
        } else {
          // Rounded soft paper confetti
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h)
        }

        ctx.restore()

        // Recycle piece to top if fallen past bottom (keep gentle flutter for 12 seconds)
        if (p.y > height + 20) {
          if (elapsed < 12) {
            p.y = -20 - Math.random() * 60
            p.x = Math.random() * width
            p.vy = 2.0 + Math.random() * 3.2
          } else {
            // Fade out gradually after 12 seconds
            p.opacity = Math.max(0, p.opacity - 0.02)
          }
        }
      })

      animationFrameId = requestAnimationFrame(render)
    }

    render()

    return () => {
      window.removeEventListener('resize', handleResize)
      cancelAnimationFrame(animationFrameId)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-50 w-full h-full"
      style={{ pointerEvents: 'none' }}
    />
  )
}
