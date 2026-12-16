import { useEffect, useEffectEvent, useRef } from 'react'
import type { Scene } from '../graphics/drawing'

type Props = { paused: boolean }

export default function Display({ draw, paused, channel = 0 }: Props & { draw: Scene; channel?: number }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const elapsed = useRef(0)

  const render = useEffectEvent(draw)
  const still = paused ? draw : undefined

  useEffect(() => {
    const element = canvas.current!
    const ctx = element.getContext('2d', { alpha: false })
    if (!ctx) return

    let frame = 0
    let previous = performance.now()

    function paint() {
      if (!ctx || !element.height) return
      const scale = element.height / 200
      const width = element.width / scale
      ctx.setTransform(scale, 0, 0, scale, 0, 0)
      ctx.fillStyle = '#000'
      ctx.fillRect(0, 0, width, 200)
      ctx.save()
      const scene = still ?? render
      scene(ctx, width, elapsed.current, channel)
      ctx.restore()
    }

    function animate(now: number) {
      if (now - previous >= 1000 / 30 - 1) {
        elapsed.current += Math.min(now - previous, 100) / 1000
        previous = now
        paint()
      }
      frame = requestAnimationFrame(animate)
    }

    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame)
      if (!element.clientWidth || !element.clientHeight) return
      const ratio = Math.min(window.devicePixelRatio, 2)
      element.width = Math.round(element.clientWidth * ratio)
      element.height = Math.round(element.clientHeight * ratio)
      paint()
      if (!paused) frame = requestAnimationFrame(animate)
    })
    observer.observe(element)

    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [still, paused, channel])

  return <canvas ref={canvas} aria-hidden="true" />
}
