export default function BrandMark({ size = 46 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="Huaxyacac Bic-O">
      <rect x="1.5" y="1.5" width="61" height="61" rx="10" fill="var(--crema)" stroke="var(--vino)" strokeWidth="3" />
      <g stroke="var(--ocre)" strokeWidth="2.2" strokeLinecap="round">
        <line x1="32" y1="7" x2="32" y2="14" />
        <line x1="19" y1="11" x2="23" y2="17" />
        <line x1="45" y1="11" x2="41" y2="17" />
        <line x1="9" y1="22" x2="16" y2="25" />
        <line x1="55" y1="22" x2="48" y2="25" />
      </g>
      <path d="M22 30a10 10 0 0 1 20 0z" fill="var(--ocre)" />
      <path d="M4 48 L18 30 L26 39 L36 26 L60 48 Z" fill="var(--vino)" />
      <circle cx="19" cy="50" r="7" fill="none" stroke="var(--agave)" strokeWidth="3" />
      <circle cx="45" cy="50" r="7" fill="none" stroke="var(--agave)" strokeWidth="3" />
      <path d="M19 50 L30 39 L45 50 M30 39 L27 35" fill="none" stroke="var(--agave)" strokeWidth="2.6"
        strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
