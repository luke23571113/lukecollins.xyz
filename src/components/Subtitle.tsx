import { profile } from '../data/profile'

export default function Subtitle() {
  return (
    <p className="subtitle">
      <span className="subject">
        <svg viewBox="0 0 18 16" aria-hidden="true">
          <path fill="#58d9ff" d="M0 1h18v14H0z" />
          <path fill="#071827" d="M1 4h16v10H1z" />
          <path fill="#021229" d="M2 2h2v1H2zM5 2h2v1H5z" />
          <path fill="#80f4de" d="M3 6h2v1h1v1h1v2H6v1H5v1H3v-2h2V8H3z" />
          <path className="mini-cursor" fill="#c7f6ff" d="M9 10h5v2H9z" />
        </svg>
        {profile.studies[0]}
      </span>
      {' + '}
      <span className="subject">
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path fill="#ffb76b" d="M1 15v-5l9-9 5 5-9 9z" />
          <path fill="#ff80a7" d="M9 2l2-2h2l3 3v2l-2 2z" />
          <path fill="#ffd9a0" d="M1 15v-5l5 5z" />
          <path fill="#91eaff" d="M8 3l1-1 5 5-1 1zM1 13l2 2H1z" />
          <path className="pencil" fill="#bc87ff" d="M1 10l7-7 5 5-7 7z" />
          <path fill="#fff" opacity=".55" d="M2 11l7-7 1 1-7 7z" />
        </svg>
        {profile.studies[1]}
      </span>
    </p>
  )
}
