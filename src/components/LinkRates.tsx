import { useEffect, useState } from 'react'

type Connection = EventTarget & { downlink?: number; uplink?: number }
const connection = (navigator as Navigator & { connection?: Connection }).connection

function formatRate(mbps?: number) {
  if (mbps === undefined || !Number.isFinite(mbps) || mbps < 0) return '—'
  if (mbps >= 1000) return `${(mbps / 1000).toFixed(1)} Gbps`
  if (mbps > 0 && mbps < 1) return `${Math.round(mbps * 1000)} kbps`
  return `${mbps.toFixed(mbps < 100 ? 1 : 0)} Mbps`
}

function readRates() {
  return { online: navigator.onLine, down: connection?.downlink, up: connection?.uplink }
}

export default function LinkRates() {
  const [rates, setRates] = useState(readRates)
  const [pageRate, setPageRate] = useState<number>()

  useEffect(() => {
    const refresh = () => {
      setRates(readRates())
      setPageRate(undefined)
    }
    connection?.addEventListener('change', refresh)
    window.addEventListener('online', refresh)
    window.addEventListener('offline', refresh)
    return () => {
      connection?.removeEventListener('change', refresh)
      window.removeEventListener('online', refresh)
      window.removeEventListener('offline', refresh)
    }
  }, [])

  useEffect(() => {
    if (rates.down !== undefined ||
        !window.PerformanceObserver?.supportedEntryTypes?.includes('resource')) return

    // use completed page downloads, ignoring cache hits and tiny files
    const observer = new PerformanceObserver(list => {
      if (!navigator.onLine) return
      for (const entry of list.getEntries() as PerformanceResourceTiming[]) {
        if (entry.transferSize > 0 && entry.encodedBodySize >= 16384 && entry.duration > 0) {
          setPageRate(entry.encodedBodySize * 8 / entry.duration / 1000)
        }
      }
    })
    observer.observe({ type: 'resource', buffered: true })
    return () => observer.disconnect()
  }, [rates.down])

  const down = formatRate(rates.online ? rates.down ?? pageRate : undefined)
  const up = formatRate(rates.online ? rates.up : undefined)
  const source = pageRate === undefined ? 'Browser estimate' : 'Last page download'
  const label = rates.online
    ? `${source}. Download ${down === '—' ? 'unavailable' : down}. Upload ${up === '—' ? 'unavailable' : up}.`
    : 'Offline'

  return (
    <div className="link-rates" role="img" aria-label={label} title={label}>
      <span>↓</span><span>{down}</span>
      <span>↑</span><span>{up}</span>
    </div>
  )
}
