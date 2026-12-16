import { useState } from 'react'
import type { WindowId } from '../data/windows'
import { createDownlink } from '../graphics/downlink'
import { createMonitor } from '../graphics/monitor'
import { createLunarOrbit, createGravityAssist } from '../graphics/orbits'
import { createRadar } from '../graphics/radar'
import Display from './Display'
import LinkRates from './LinkRates'
import '../styles/graphics.css'

type GraphicId = Exclude<WindowId, 'terminal'>

const scenes = {
  lunar: createLunarOrbit,
  relay: createDownlink,
  flyby: createGravityAssist,
  radar: createRadar,
  signals: createMonitor,
}

export default function GraphicsPanel({ id, paused }: { id: GraphicId; paused: boolean }) {
  const [draw] = useState(scenes[id])
  const [channel, setChannel] = useState(0)
  const display = <Display draw={draw} paused={paused} channel={channel} />

  if (id === 'signals') {
    return (
      <button className="scene" title="Retune signals"
        aria-label={`Retune signals, simulated channel ${channel + 1} of 4`}
        onClick={() => setChannel(current => (current + 1) % 4)}>
        {display}
      </button>
    )
  }

  return (
    <div className="scene">
      {display}
      {id === 'relay' && <LinkRates />}
    </div>
  )
}
