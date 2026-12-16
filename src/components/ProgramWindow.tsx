import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { createPortal } from 'react-dom'
import type { Program } from '../utils/commands'
import type { Scene } from '../graphics/drawing'
import { drawShip } from '../graphics/ship'
import { drawJump } from '../graphics/jump'
import Display from './Display'
import '../styles/program.css'

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))

type DialProps = {
  label: string
  value: number
  max: number
  unit: string
  change: (value: number) => void
}

function Dial({ label, value, max, unit, change }: DialProps) {
  const rotation = value / max * 270 - 135
  function turn(event: PointerEvent<HTMLInputElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    const dx = event.clientX - box.left - box.width / 2
    const dy = event.clientY - box.top - box.height / 2
    if (Math.hypot(dx, dy) < 4) return
    const degrees = Math.atan2(dx, -dy) * 180 / Math.PI
    change(Math.round(clamp(degrees / 270 + .5, 0, 1) * max))
  }
  return (
    <label className="dial">
      <span className="knob">
        <span style={{ transform: `rotate(${rotation}deg)` }} />
        <input type="range" min={0} max={max} value={value} aria-label={label}
          aria-valuetext={value + unit} onChange={event => change(event.currentTarget.valueAsNumber)}
          onPointerDown={event => {
            event.preventDefault()
            event.currentTarget.focus()
            event.currentTarget.setPointerCapture(event.pointerId)
            turn(event)
          }}
          onPointerMove={event => {
            if (event.currentTarget.hasPointerCapture(event.pointerId)) turn(event)
          }} />
      </span>
      <span>{label}<b>{value}{unit}</b></span>
    </label>
  )
}

type Props = { program: Program; paused: boolean; close: () => void }

export default function ProgramWindow({ program, paused, close }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const ship = program === 'ship.sh'
  const secret = program === '.secret.sh'
  const [stopped, setStopped] = useState(paused)
  const [active, setActive] = useState(ship)
  const [power, setPower] = useState(42)
  const [trim, setTrim] = useState(ship ? 14 : 30)
  const [aim, setAim] = useState({ x: 0, y: 0 })
  const drag = useRef({ x: 0, y: 0 })
  const motion = useRef({ last: 0, yaw: 0, travel: 0, boost: 0 })

  useEffect(() => {
    const modal = dialog.current!
    modal.showModal()
    return () => modal.close()
  }, [])

  const draw: Scene = (ctx, width, t) => {
    const m = motion.current
    const dt = t - m.last
    m.last = t
    const target = Number(ship ? power === 100 : active)
    m.boost = stopped ? target : target + (m.boost - target) * Math.exp(-dt * 4)
    if (ship) {
      const rush = Math.max(0, power - 90)
      m.travel += dt * (power * 1.8 + rush * 35 + m.boost * 900)
      if (active) {
        if (target) {
          // ease into a trailing view on the shortest arc
          const delta = Math.PI - (m.yaw + aim.x - 1.02)
          m.yaw += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 3))
        } else {
          m.yaw += dt * .35
        }
      }
      drawShip(ctx, width, t, -1.02 + m.yaw + aim.x, .56 + aim.y, trim, power, m.travel, m.boost)
    } else {
      m.travel += dt * (.2 + power * .043 + m.boost * 9)
      drawJump(ctx, width, m.travel, m.boost, trim, aim.x, aim.y)
    }
  }

  function steer(x: number, y: number) {
    if (ship) setActive(false)
    setAim({ x: ship ? x : clamp(x, -1, 1), y: clamp(y, -1, 1) })
  }

  function point(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    if (ship) {
      steer((event.clientX - drag.current.x) * 6 / box.width, (event.clientY - drag.current.y) * 3 / box.height)
    } else {
      steer((event.clientX - box.left - box.width / 2) / (box.width * .24),
        (event.clientY - box.top - box.height / 2) / (box.height * .225))
    }
  }

  function reset() {
    setActive(ship)
    setPower(42)
    setTrim(ship ? 14 : 30)
    setAim({ x: 0, y: 0 })
    Object.assign(motion.current, { yaw: 0, travel: 0, boost: 0 })
  }

  const hint = ship ? 'drag to rotate' : 'drag to steer'
  return createPortal(
    <dialog className="program" ref={dialog} aria-labelledby="program-name"
      onCancel={event => { event.preventDefault(); close() }}
      onClick={event => { if (event.target === event.currentTarget) close() }}>
      <div>
        <header>
          <span id="program-name">~/{program}</span>
          {!secret && <button onClick={() => setStopped(!stopped)} aria-label={stopped ? 'Play animation' : 'Pause animation'}>
            {stopped ? '▶' : 'Ⅱ'}
          </button>}
          <button className="close" aria-label="Close window" onClick={close}>×</button>
        </header>
        {secret ? <div className="viewport" /> : <>
          <div className="viewport" tabIndex={0} role="group" aria-label={hint + ' or use arrow keys'}
            onKeyDown={event => {
              if (!event.key.startsWith('Arrow')) return
              event.preventDefault()
              const dx = Number(event.key === 'ArrowRight') - Number(event.key === 'ArrowLeft')
              const dy = Number(event.key === 'ArrowDown') - Number(event.key === 'ArrowUp')
              steer(aim.x + dx * .15, aim.y + dy * .1)
            }}
            onPointerDown={event => {
              const area = event.currentTarget
              area.setPointerCapture(event.pointerId)
              drag.current = {
                x: event.clientX - aim.x * area.clientWidth / 6,
                y: event.clientY - aim.y * area.clientHeight / 3,
              }
              point(event)
            }}
            onPointerMove={event => {
              if (event.currentTarget.hasPointerCapture(event.pointerId)) point(event)
            }}>
            <Display draw={draw} paused={stopped} fps={ship ? 60 : 30} />
            <div className="designation">{ship ? 'KESTREL / 07' : 'TRANSIT / 01'}</div>
            {ship && power > 90 && (
              <div className="flight-mode">{power === 100 ? 'HYPERDRIVE' : 'OVERDRIVE'}</div>
            )}
            <div className="instruction">{hint}</div>
          </div>
          <div className="controls">
            <Dial label={ship ? 'thrust' : 'speed'} value={power} max={100} unit="%" change={setPower} />
            <Dial label={ship ? 'wings' : 'twist'} value={trim} max={ship ? 48 : 100} unit={ship ? '°' : '%'} change={setTrim} />
            <button aria-pressed={active && !stopped} onClick={() => {
              setActive(stopped || !active)
              setStopped(false)
            }}>{ship ? (power === 100 ? 'chase' : 'spin') : 'jump'}</button>
            <button onClick={reset}>reset</button>
          </div>
        </>}
      </div>
    </dialog>, document.body
  )
}
