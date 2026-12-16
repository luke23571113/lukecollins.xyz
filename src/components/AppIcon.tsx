const icons = {
  terminal: <><rect x="2" y="4" width="20" height="16" /><path d="m6 9 3 3-3 3m6 0h5" /></>,
  lunar: <><circle cx="12" cy="12" r="7" /><ellipse cx="12" cy="12" rx="11.5" ry="3.2" transform="rotate(-25 12 12)" /><circle cx="19" cy="6" r="1.6" fill="currentColor" /></>,
  relay: <><path d="M3 8a9 9 0 0 0 13 13L3 8ZM9 15l5-5m1-5a4 4 0 0 1 4 4m-4-8a8 8 0 0 1 8 8" /><circle cx="14" cy="10" r="1" /></>,
  flyby: <><circle cx="13" cy="12" r="4" /><path d="M2 21C30 21 25 3 5 3m3-2L4 3l3 4" /></>,
  radar: <><circle cx="12" cy="12" r="10" /><path d="M18 12a6 6 0 1 1-6-6m0 6 7-7" /><circle cx="9" cy="14" r="1.3" fill="currentColor" /></>,
  signals: <path d="M2 5h20M2 19h20M1 13h5l3-6 4 10 3-7 2 3h5" />,
  'ship.sh': <path d="M12 2 4 16v4l8-4 8 4v-4L12 2Zm0 0v14m-3 4v2m6-2v2" />,
  'jump.sh': <><path d="M7 3h10l5 9-5 9H7l-5-9z"/><path d="m8 8 4 4-4 4m5-8 4 4-4 4" /></>,
  '.secret.sh': <><rect x="5" y="10" width="14" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3" /></>,
  commander: <path fill="currentColor" stroke="none" d="m12 1 10 17-10-5-10 5L12 1Zm0 15 9 4-2 2-7-3-7 3-2-2 9-4Z" />,
}

export type AppIconId = keyof typeof icons

export default function AppIcon({ id }: { id: AppIconId }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
      strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
      {icons[id]}
    </svg>
  )
}
