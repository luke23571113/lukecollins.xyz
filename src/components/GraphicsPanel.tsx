import { useState } from 'react'
import LinkRates from './LinkRates'
import { createLunarOrbit, createGravityAssist } from '../graphics/orbits'
import { createDownlink } from '../graphics/downlink'
import { createMonitor } from '../graphics/monitor'
import Display from './Display'
import '../styles/graphics.css'

type Props = { paused: boolean }

export default function GraphicsPanel({ paused, stage }: Props & { stage: number }) {
  const [lunarOrbit] = useState(createLunarOrbit)
  const [downlink] = useState(createDownlink)
  const [gravityAssist] = useState(createGravityAssist)
  const [monitor] = useState(createMonitor)
  const [channel, setChannel] = useState(0)
  return (
    <>
      <figure className="frame lunar" data-waiting={stage < 2} aria-label="Green moon and red formation orbiting a blue planet">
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
      <figure className="frame flyby" data-waiting={stage < 4}
        aria-label="Gravity assist with a solid green trail, dotted predicted path and a diamond at closest approach">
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
