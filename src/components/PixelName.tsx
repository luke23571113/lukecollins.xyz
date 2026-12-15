import { useEffect, useRef } from 'react'

const name = 'Luke Collins'

export default function PixelName() {
  const title = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const element = title.current!
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // sample the serif outlines on a small pixel grid
    const font = '32px ' + getComputedStyle(element).fontFamily
    ctx.font = font
    canvas.width = Math.ceil(ctx.measureText(name).width) + 2
    canvas.height = 36
    ctx.font = font
    ctx.fillText(name, 1, 29)
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height)
    for (let i = 3; i < pixels.data.length; i += 4) {
      pixels.data[i] = pixels.data[i] > 82 ? 255 : 0
    }
    ctx.putImageData(pixels, 0, 0)
    element.style.setProperty('--letters', 'url(' + canvas.toDataURL() + ')')
    element.classList.add('pixelated')
  }, [])

  return <span ref={title} className="pixel-name">{name}</span>
}
