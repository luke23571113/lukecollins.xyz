import { profile } from '../data/profile'

export default function Subtitle() {
  return (
    <p className="subtitle">
      <span className="subject subject-cs">
        <svg viewBox="0 0 18 16" aria-hidden="true">
          <path fill="currentColor" d="M0 1h18v14H0z" />
          <path fill="#071827" d="M1 4h16v10H1z" />
          <path fill="#021229" d="M2 2h2v1H2zM5 2h2v1H5z" />
          <path fill="currentColor" d="M3 6h2v1h1v1h1v2H6v1H5v1H3v-2h2V8H3z" />
          <path className="mini-cursor" fill="#c7f6ff" d="M9 10h5v2H9z" />
        </svg>
        {profile.studies[0]}
      </span>
      <span className="subject-join">+</span>
      <span className="subject subject-mad">
        <svg viewBox="0 0 18 16" aria-hidden="true">
          <path fill="currentColor" d="M0 1h18v14H0z" />
          <path className="film-strip" stroke="#160c29" strokeWidth="2" strokeDasharray="2 2" d="M2 1v14M16 1v14" />
          <path fill="#412075" d="M4 2h10v12H4z" />
          <path fill="currentColor" d="M10 4h3v3h-3z" />
          <path fill="#ff81b0" d="M4 9h2V7h2v2h2v2h2v3H4z" />
          <path fill="#60dbff" d="M7 12h2v-2h2V8h2v2h1v4H7z" />
        </svg>
        {profile.studies[1]}
      </span>
    </p>
  )
}
