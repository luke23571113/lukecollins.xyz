import { useEffect, useRef } from 'react'
import { startup } from '../graphics/startup'
import '../styles/boot.css'

const notes = [294, 440, 554, 659, 880]

function chime(audio: AudioContext, pitch: number) {
  const now = audio.currentTime
  for (const harmonic of [1, 2.01]) {
    const tone = audio.createOscillator()
    const volume = audio.createGain()
    const hz = pitch * harmonic
    tone.frequency.setValueAtTime(hz * .74, now)
    tone.frequency.exponentialRampToValueAtTime(hz, now + .055)
    volume.gain.setValueAtTime(0, now)
    volume.gain.linearRampToValueAtTime(.065 / harmonic, now + .012)
    volume.gain.exponentialRampToValueAtTime(.0001, now + .32)
    tone.connect(volume).connect(audio.destination)
    tone.start(now)
    tone.stop(now + .33)
  }
}

export default function Boot({ reducedMotion }: { reducedMotion: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const ctx = canvas.current!.getContext('2d')
    if (!ctx) return
    const start = performance.now()
    let frame = 0
    function tick(now: number) {
      const seconds = (now - start) / 1000
      startup(ctx!, seconds, reducedMotion)
      if (seconds < 2.3) frame = requestAnimationFrame(tick)
    }
    tick(start)
    return () => cancelAnimationFrame(frame)
  }, [reducedMotion])

  useEffect(() => {
    const workstation = canvas.current!.parentElement!
    if (!window.AudioContext) return
    let audio: AudioContext
    try {
      audio = new AudioContext()
    } catch {
      return
    }
    let index = 0

    // only visible windows emit an animation event
    function onOpen(event: AnimationEvent) {
      if (event.animationName !== 'power-on' || audio.state !== 'running') return
      chime(audio, notes[index % notes.length])
      index++
    }
    workstation.addEventListener('animationstart', onOpen)
    return () => {
      workstation.removeEventListener('animationstart', onOpen)
      void audio.close()
    }
  }, [])

  return <canvas className="startup" width="960" height="760" ref={canvas} aria-hidden="true" />
}
