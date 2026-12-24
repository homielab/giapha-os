import { useEffect, useRef, type RefObject } from 'react'

import type { Point } from '@/utils/hall/scene'

/** Size of the drawing the tips are given in (the scene's viewBox). */
const VIEW_W = 1000
const VIEW_H = 760
/** Puffs each stick lets go per second. */
const RATE = 34
/** Seconds the sticks take to be set in the bowl before they smoke. */
const PLACING_SECONDS = 0.9

interface Puff {
  x: number
  y: number
  age: number
  life: number
  phase: number
  drift: number
  speed: number
}

function smokeSprite(): HTMLCanvasElement {
  const sprite = document.createElement('canvas')
  sprite.width = sprite.height = 64
  const ctx = sprite.getContext('2d')
  if (ctx) {
    const fade = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
    fade.addColorStop(0, 'rgba(238,232,222,1)')
    fade.addColorStop(0.45, 'rgba(238,232,222,.42)')
    fade.addColorStop(1, 'rgba(238,232,222,0)')
    ctx.fillStyle = fade
    ctx.fillRect(0, 0, 64, 64)
  }
  return sprite
}

/**
 * Draws incense smoke on a canvas laid over the scene: soft puffs let go at
 * each glowing tip, close enough to read as one thread that rises straight,
 * then curls and thins out.
 *
 * `tips` are the glowing tips in viewBox units, or null when nothing burns.
 * Incense already burning when the page opens starts with its smoke in the
 * air. The loop stops while the scene is off screen or the tab is hidden,
 * and when the user asks for less motion one still frame is drawn instead.
 */
export function useIncenseSmoke(
  sceneRef: RefObject<HTMLElement | null>,
  canvasRef: RefObject<HTMLCanvasElement | null>,
  tips: Point[] | null
) {
  const tipsRef = useRef(tips)
  const wakeRef = useRef<(() => void) | null>(null)
  const burning = tips !== null

  useEffect(() => {
    tipsRef.current = tips
  })

  useEffect(() => {
    const scene = sceneRef.current
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!scene || !canvas || !ctx) return

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const sprite = smokeSprite()
    let puffs: Puff[] = []
    let width = 0
    let height = 0
    let scale = 1
    let offsetX = 0
    let offsetY = 0
    let time = 0
    let last = 0
    let frame = 0
    let owed = 0
    let visible = true
    // Negative while the sticks are being set in the bowl.
    let burnTime = tipsRef.current ? PLACING_SECONDS + 8 : 0
    let wasBurning = tipsRef.current !== null

    const fit = () => {
      const box = scene.getBoundingClientRect()
      const ratio = Math.min(2, window.devicePixelRatio || 1)
      width = canvas.width = Math.round(box.width * ratio)
      height = canvas.height = Math.round(box.height * ratio)
      // The drawing covers the box (preserveAspectRatio slice).
      scale = Math.max(width / VIEW_W, height / VIEW_H)
      offsetX = (width - VIEW_W * scale) / 2
      offsetY = (height - VIEW_H * scale) / 2
    }

    const step = (dt: number) => {
      time += dt
      const now = tipsRef.current
      if (now && !wasBurning) burnTime = 0
      wasBurning = now !== null
      if (now) {
        burnTime += dt
        const lit = burnTime - PLACING_SECONDS
        if (lit > 0) {
          owed += dt * RATE * Math.min(1, lit / 2.5)
          while (owed >= 1) {
            owed -= 1
            now.forEach(([x, y], i) =>
              puffs.push({
                x,
                y,
                age: 0,
                life: 6.5 + Math.random() * 2.5,
                phase: i * 2.2,
                drift: (Math.random() - 0.5) * 5,
                speed: 21 + Math.random() * 5
              })
            )
          }
        }
      }
      for (const puff of puffs) {
        puff.age += dt
        // Straight near the tip, curling more the higher it gets.
        const curl = Math.min(1, Math.max(0, (puff.age - 0.45) / 2.2))
        puff.y -= (puff.speed + 9 * Math.min(1, puff.age)) * dt
        puff.x +=
          (curl *
            (Math.sin(puff.y * 0.046 + time * 1.05 + puff.phase) * 17 +
              Math.sin(puff.y * 0.017 - time * 0.47 + puff.phase * 1.7) * 21 +
              puff.drift) +
            Math.sin(time * 0.19) * 5 * curl) *
          dt
      }
      puffs = puffs.filter((puff) => puff.age < puff.life)
    }

    const draw = () => {
      ctx.clearRect(0, 0, width, height)
      for (const puff of puffs) {
        const radius =
          (1.5 + puff.age * 2.1 + puff.age * puff.age * 0.75) * scale
        ctx.globalAlpha =
          0.1 *
          Math.pow(1 - puff.age / puff.life, 1.25) *
          Math.min(1, puff.age * 5)
        ctx.drawImage(
          sprite,
          offsetX + puff.x * scale - radius,
          offsetY + puff.y * scale - radius,
          radius * 2,
          radius * 2
        )
      }
      ctx.globalAlpha = 1
    }

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000 || 0)
      last = now
      step(dt)
      draw()
      frame =
        visible && (tipsRef.current || puffs.length > 0)
          ? requestAnimationFrame(loop)
          : 0
    }

    const wake = () => {
      if (still) {
        // One frame of smoke already in the air, or none.
        puffs = []
        if (tipsRef.current) {
          burnTime = PLACING_SECONDS + 8
          for (let i = 0; i < 240; i++) step(1 / 30)
        }
        draw()
        return
      }
      if (frame || !visible) return
      last = performance.now()
      frame = requestAnimationFrame(loop)
    }
    wakeRef.current = wake

    fit()
    // Smoke of incense lit before the page opened.
    if (tipsRef.current && !still) for (let i = 0; i < 240; i++) step(1 / 30)

    const resize = new ResizeObserver(() => {
      fit()
      if (!frame) draw()
    })
    resize.observe(scene)
    let onScreen = true
    const setVisible = () => {
      visible = onScreen && document.visibilityState === 'visible'
      if (visible) wake()
    }
    const watch = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting
      setVisible()
    })
    watch.observe(scene)
    document.addEventListener('visibilitychange', setVisible)
    wake()

    return () => {
      wakeRef.current = null
      if (frame) cancelAnimationFrame(frame)
      resize.disconnect()
      watch.disconnect()
      document.removeEventListener('visibilitychange', setVisible)
    }
  }, [sceneRef, canvasRef])

  // Incense lit (or burnt out) after the page opened.
  useEffect(() => {
    wakeRef.current?.()
  }, [burning])
}
