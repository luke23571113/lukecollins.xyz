import { useLayoutEffect, useRef } from 'react'

type Anchor = { row: HTMLElement | null; offset: number }

// keep the first visible command at the same offset when its text rewraps
function readAnchor(screen: HTMLElement): Anchor | null {
  const { scrollHeight, clientHeight, scrollTop } = screen
  if (scrollHeight - clientHeight - scrollTop <= 2) return null

  const rows = screen.getElementsByClassName('entry')
  let start = 0
  let end = rows.length
  while (start < end) {
    const mid = Math.floor((start + end) / 2)
    const row = rows[mid] as HTMLElement
    if (row.offsetTop + row.offsetHeight <= scrollTop) start = mid + 1
    else end = mid
  }

  const row = rows[start] as HTMLElement | undefined
  if (!row || scrollTop <= 0 || row.offsetTop >= scrollTop + clientHeight) {
    return { row: null, offset: scrollTop }
  }
  return { row, offset: scrollTop - row.offsetTop }
}

export default function useTerminalViewport(input: string, position: number) {
  const screen = useRef<HTMLDivElement>(null)
  const field = useRef<HTMLInputElement>(null)
  const cursor = useRef<HTMLSpanElement>(null)
  const anchor = useRef<Anchor | null>(null)

  function syncCursor() {
    const command = field.current
    const block = cursor.current
    if (!command || !block) return
    const index = command.selectionStart ?? command.value.length
    block.hidden = index !== command.selectionEnd
    block.style.left = `clamp(0px, ${index}ch - ${command.scrollLeft}px, 100% - 1ch)`
    block.textContent = command.value.charAt(index)
  }

  function followPrompt() {
    anchor.current = null
    const area = screen.current
    if (area) area.scrollTop = area.scrollHeight
  }

  useLayoutEffect(() => {
    if (input || position) followPrompt()
    else {
      anchor.current = { row: null, offset: 0 }
      if (screen.current) screen.current.scrollTop = 0
    }
    syncCursor()
  }, [input, position])

  useLayoutEffect(() => {
    const area = screen.current!
    const command = field.current!
    let width = 0
    let height = 0
    let restored = 0

    function remember() {
      // ignore scroll events from resizing, hiding or restoring the window
      if (!width || !height || area.clientWidth !== width || area.clientHeight !== height) return
      if (area.scrollTop === restored) return
      anchor.current = readAnchor(area)
      restored = area.scrollTop
    }

    const observer = new ResizeObserver(() => {
      width = area.clientWidth
      height = area.clientHeight
      if (!width || !height) return
      const saved = anchor.current
      area.scrollTop = saved ? (saved.row?.offsetTop ?? 0) + saved.offset : area.scrollHeight
      restored = area.scrollTop

      // a blurred command can shrink around its caret
      if (command.selectionStart === command.selectionEnd) {
        const cell = parseFloat(getComputedStyle(cursor.current!).width)
        const x = (command.selectionStart ?? 0) * cell
        if (x < command.scrollLeft) command.scrollLeft = x
        else if (x > command.scrollLeft + command.clientWidth) command.scrollLeft = x - command.clientWidth
      }
      syncCursor()
    })

    observer.observe(area)
    observer.observe(command)
    // the pixel heading can settle a frame after the grid
    observer.observe(area.querySelector('h1')!)
    area.addEventListener('scroll', remember)
    return () => {
      observer.disconnect()
      area.removeEventListener('scroll', remember)
    }
  }, [])

  return { screen, field, cursor, syncCursor, followPrompt }
}
