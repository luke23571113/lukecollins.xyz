import { useLayoutEffect, useReducer, useRef, useState } from 'react'
import type { WindowId } from '../data/windows'
import { desktopReducer, getLayout, getPreset, initialDesktop, type DesktopAction } from '../utils/layout'

const currentPreset = () => getPreset(window.innerWidth, window.innerHeight)

export default function useDesktop(paused: boolean) {
  const [state, dispatch] = useReducer(desktopReducer, initialDesktop)
  const [preset, setPreset] = useState(currentPreset)
  const [keyboard, setKeyboard] = useState(false)
  const [initialView, setInitialView] = useState(true)
  const desktop = useRef<HTMLElement>(null)
  const previousBounds = useRef(new Map<HTMLElement, DOMRect>())
  const nextFocus = useRef<WindowId | 'first' | null>(null)

  useLayoutEffect(() => {
    const root = desktop.current!.parentElement!
    const viewport = window.visualViewport

    function syncKeyboard() {
      // on ios the keyboard shrinks the visual viewport only
      const height = viewport?.height ?? window.innerHeight
      const typing = document.activeElement?.id === 'command'
      const keyboardOpen = typing && viewport?.scale === 1 && window.innerHeight - height > 100
      if (keyboardOpen) root.style.setProperty('--desktop-height', height + 'px')
      else root.style.removeProperty('--desktop-height')
      setKeyboard(keyboardOpen && height < 520)
    }

    function resize() {
      const next = currentPreset()
      setPreset(next)
      dispatch({ type: 'resize', preset: next })
      syncKeyboard()
    }

    window.addEventListener('resize', resize)
    viewport?.addEventListener('resize', syncKeyboard)
    document.addEventListener('focusout', syncKeyboard)
    return () => {
      window.removeEventListener('resize', resize)
      viewport?.removeEventListener('resize', syncKeyboard)
      document.removeEventListener('focusout', syncKeyboard)
      root.style.removeProperty('--desktop-height')
    }
  }, [])

  const { open, maximized } = state
  const focusTerminal = keyboard && open.includes('terminal') && (!maximized || maximized === 'terminal')
  const layout = getLayout(open, focusTerminal ? 'terminal' : maximized, preset)

  function change(action: DesktopAction) {
    setInitialView(false)
    if (!paused && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      for (const frame of desktop.current!.querySelectorAll<HTMLElement>('.frame:not([hidden])')) {
        previousBounds.current.set(frame, frame.getBoundingClientRect())
      }
    }
    if (action.type === 'close') nextFocus.current = 'first'
    if (action.type === 'toggle') nextFocus.current = action.id
    dispatch(action)
  }

  useLayoutEffect(() => {
    const main = desktop.current!
    const target = nextFocus.current
    if (target) {
      const frame = target === 'first' ? '.frame:not([hidden])' : '.' + target
      const focus = main.querySelector<HTMLElement>(frame + ' [data-action="maximize"]') ?? main
      focus.focus({ preventScroll: true })
      nextFocus.current = null
    }

    // animate between measured slots without resizing the canvases on each frame
    for (const [frame, before] of previousBounds.current) {
      if (frame.hidden) continue
      const after = frame.getBoundingClientRect()
      if (!after.width || !after.height) continue
      const move = `translate(${before.x - after.x}px, ${before.y - after.y}px)`
      const scale = `scale(${before.width / after.width}, ${before.height / after.height})`
      frame.animate([{ transform: `${move} ${scale}` }, { transform: 'none' }],
        { duration: 165, easing: 'ease-out' })
    }
    previousBounds.current.clear()
  }, [state])

  return { ...layout, desktop, preset, open, maximized, focusTerminal, initialView, change }
}
