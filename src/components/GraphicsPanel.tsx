import { useEffect, useRef, useState } from 'react'
import LinkRates from './LinkRates'
import { lunarOrbit, gravityAssist } from '../graphics/orbits'
import { downlink } from '../graphics/downlink'
import { monitor } from '../graphics/monitor'
import type { Scene } from '../graphics/drawing'
import '../styles/graphics.css'

type Props = { paused: boolean }

function Display({ draw, paused, channel = 0 }: Props & { draw: Scene; channel?: number }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const elapsed = useRef(0)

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
      draw(ctx, width, elapsed.current, channel)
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
  }, [draw, paused, channel])

  return <canvas ref={canvas} aria-hidden="true" />
}

export default function GraphicsPanel({ paused, stage }: Props & { stage: number }) {
  const [channel, setChannel] = useState(0)
  return (
    <>
      <figure className="frame lunar" data-waiting={stage < 2} aria-label="Moon and red formation orbiting a planet">
        <figcaption>lunar orbit</figcaption>
        <div className="scene"><Display draw={lunarOrbit} paused={paused} /></div>
      </figure>
      <figure className="frame relay" data-waiting={stage < 3} aria-label="Satellite transmitting to the planet below">
        <figcaption>downlink</figcaption>
        <div className="scene">
          <Display draw={downlink} paused={paused} />
          <LinkRates />
        </div>
      </figure>
      <figure className="frame flyby" data-waiting={stage < 4} aria-label="Spacecraft on a gravity assist trajectory">
        <figcaption>gravity assist</figcaption>
        <div className="scene"><Display draw={gravityAssist} paused={paused} /></div>
      </figure>
      <figure className="frame signals" data-waiting={stage < 5}>
        <figcaption>signal monitor</figcaption>
        <button className="scene" title="Retune signals" aria-label="Retune signals"
          onClick={() => setChannel((channel + 1) % 4)}>
          <Display draw={monitor} paused={paused} channel={channel} />
        </button>
      </figure>
    </>
  )
}
