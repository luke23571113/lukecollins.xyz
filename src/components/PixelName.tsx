import { useEffect, useRef } from 'react'

const rows = [
  '##........  ........  ##......  ........       ..#####..  ........  ##..  ##..  ##  ........  ........',
  '##........  ........  ##......  ........       .#######.  ........  ##..  ##..  ##  ........  ........',
  '##........  ........  ##......  ........       ##.....##  ........  ##..  ##..  ..  ........  ........',
  '##........  ........  ##......  ........       ##.....##  ........  ##..  ##..  ..  ........  ........',
  '##........  ##....##  ##....##  ..####..       ##.......  ..####..  ##..  ##..  ##  ######..  ..######',
  '##........  ##....##  ##...###  .######.       ##.......  .######.  ##..  ##..  ##  #######.  .#######',
  '##........  ##....##  ##..###.  ##....##       ##.......  ##....##  ##..  ##..  ##  ##....##  ##......',
  '##........  ##....##  ##.###..  ##....##       ##.......  ##....##  ##..  ##..  ##  ##....##  ##......',
  '##........  ##....##  #####...  ########       ##.......  ##....##  ##..  ##..  ##  ##....##  .#####..',
  '##........  ##....##  #####...  ########       ##.......  ##....##  ##..  ##..  ##  ##....##  ..#####.',
  '##........  ##....##  ##.###..  ##......       ##.....##  ##....##  ##..  ##..  ##  ##....##  ......##',
  '##........  ##....##  ##..###.  ##......       ##.....##  ##....##  ##..  ##..  ##  ##....##  ......##',
  '##########  .#######  ##...###  .#######       .#######.  .######.  ####  ####  ##  ##....##  #######.',
  '##########  ..######  ##....##  ..######       ..#####..  ..####..  .###  .###  ##  ##....##  ######..',
]

const columns = rows[0].length + 2
const sweepPeriod = 4.8
const violetSpacing = columns / 3
const glints = [[13, 5], [33, 9], [56, 3], [69, 10], [88, 5]]
// smaller glints between passes of the white crest
const sparks = [
  { x: 75, y: 6, phase: .1 },
  { x: 23, y: 4, phase: .28 },
  { x: 97, y: 8, phase: .42 },
  { x: 49, y: 6, phase: .6 },
  { x: 2, y: 4, phase: .7 },
  { x: 59, y: 11, phase: .9 },
]
const blues = [
  [215, 248, 255], [142, 224, 255], [79, 203, 255], [34, 177, 255],
  [19, 157, 255], [11, 135, 255], [15, 113, 249], [29, 95, 233],
  [36, 91, 225], [19, 113, 250], [13, 144, 255], [24, 172, 255],
  [57, 201, 255], [115, 228, 255],
]

const pixels = rows.flatMap((row, y) => {
  // step the slant by whole columns
  const shift = Math.floor((rows.length - 1 - y) / 5)
  return [...row].flatMap((cell, index) => {
    if (cell !== '#') return []
    const x = index + shift
    const ripple = x * .14 + y * .34
    // stagger nearby pixels so each spark spreads outward
    const spark = sparks.find(s => Math.hypot(x - s.x, y - s.y) < 5)
    const radius = spark ? Math.hypot(x - spark.x, y - spark.y) : 0
    const flash = spark && { phase: spark.phase + radius * .01, intensity: falloff(radius, 3) }
    return [{ x, y, ripple, flash }]
  })
})

function mix(from: number, to: number, amount: number) {
  return Math.round(from + (to - from) * amount)
}

function falloff(distance: number, width: number) {
  return Math.exp(-((distance / width) ** 2))
}

function wrappedDistance(offset: number, spacing: number) {
  return offset - spacing * Math.round(offset / spacing)
}

function shine(ctx: CanvasRenderingContext2D, x: number, y: number, step: number, strength: number, tilt = 0) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(tilt)
  ctx.scale(step, step)
  ctx.globalCompositeOperation = 'lighter'
  ctx.globalAlpha = strength
  const flare = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
  flare.addColorStop(0, '#ffffff')
  flare.addColorStop(.26, '#affaffb0')
  flare.addColorStop(1, '#448aff00')
  ctx.fillStyle = flare
  for (const [w, h] of [[2, 2], [6, .28], [.25, 2.6]]) {
    ctx.save()
    ctx.scale(w, h)
    ctx.fillRect(-1, -1, 2, 2)
    ctx.restore()
  }
  ctx.restore()
}

export default function PixelName({ paused }: { paused: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const glow = useRef<HTMLCanvasElement>(null)
  const elapsed = useRef(0)

  useEffect(() => {
    const element = canvas.current!
    const ctx = element.getContext('2d')
    const halo = glow.current!.getContext('2d')
    if (!ctx || !halo) return

    let frame = 0
    let last = performance.now()
    let step = 0

    const paint = () => {
      if (!step) return
      const size = Math.max(1, Math.round(step * .61))
      const inset = Math.floor((step - size) / 2)
      const center = inset + size / 2
      const time = elapsed.current / sweepPeriod
      const angle = time * Math.PI * 2
      const crest = columns * (time + .36)
      ctx.clearRect(0, 0, element.width, element.height)
      halo.clearRect(0, 0, columns, rows.length)

      const fromCrest = (x: number, y: number) => {
        const offset = x - crest + .5 * y + 2 * Math.sin(y * .42 + angle)
        return wrappedDistance(offset, columns)
      }

      for (const { x, y, ripple, flash } of pixels) {
        const distance = fromCrest(x, y)
        const violet = falloff(wrappedDistance(distance + 12, violetSpacing), 7)
        const white = falloff(distance, 3.5)
        const pulse = (.5 + .5 * Math.cos(ripple - angle * 2)) ** 5
        const cyan = .68 * falloff(y - 6.5 - 5 * Math.sin(x * .15 + angle), 1.7)
        const sparkle = flash ? flash.intensity * falloff(wrappedDistance(time - flash.phase, 1), .026) : 0
        const light = 1 - (1 - white) * (1 - pulse * .73) * (1 - sparkle)
        const [r, g, b] = blues[y]
        const red = mix(mix(mix(r, 76, cyan), 166, violet), 248, light)
        const green = mix(mix(mix(g, 255, cyan), 53, violet), 255, Math.sqrt(light))
        const blue = mix(b, 255, Math.max(light, violet, cyan))

        const color = `rgb(${red}, ${green}, ${blue})`
        ctx.fillStyle = color
        ctx.beginPath()
        ctx.roundRect(x * step + inset, y * step + inset, size, size, size * .2)
        ctx.fill()

        // the glow follows the lit cells, leaving the faces sharp
        halo.fillStyle = color
        halo.globalAlpha = .24 + .25 * violet + .33 * light + .18 * cyan
        halo.fillRect(x, y, 1, 1)
      }

      for (const [x, y] of glints) {
        const strength = falloff(fromCrest(x, y), 2.25)
        if (strength > .01) shine(ctx, x * step + center, y * step + center, step, strength)
      }
      for (const { x, y, phase } of sparks) {
        const age = wrappedDistance(time - phase, 1)
        const strength = falloff(age, .025)
        if (strength > .01) {
          shine(ctx, x * step + center, y * step + center, step * .65, strength, Math.PI / 4 + age * 6)
        }
      }
    }

    const resize = new ResizeObserver(([entry]) => {
      // fit a whole number of device pixels in every cell
      const ratio = window.devicePixelRatio
      step = Math.floor(entry.contentRect.width * ratio / columns)
      if (!step) return
      element.width = columns * step
      element.height = rows.length * step
      element.style.width = `${element.width / ratio}px`
      glow.current!.style.width = element.style.width
      paint()
    })

    const animate = (now: number) => {
      if (now - last >= 1000 / 30 - 1) {
        elapsed.current += Math.min(now - last, 100) / 1000
        last = now
        paint()
      }
      frame = requestAnimationFrame(animate)
    }

    resize.observe(element.parentElement!)
    if (!paused) frame = requestAnimationFrame(animate)
    return () => {
      resize.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [paused])

  return (
    <>
      <span className="name-text">Luke Collins</span>
      <canvas className="name-glow" ref={glow} aria-hidden="true" width={columns} height={rows.length} />
      <canvas className="pixel-name" ref={canvas} aria-hidden="true"
        width={columns} height={rows.length} />
    </>
  )
}
