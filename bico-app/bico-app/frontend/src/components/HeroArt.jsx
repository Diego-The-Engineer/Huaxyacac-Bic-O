export default function HeroArt() {
  return (
    <svg viewBox="0 0 480 340" role="img" aria-label="Sol sobre las montañas de Oaxaca" style={{ width: '100%', height: 'auto' }}>
      <g stroke="var(--ocre)" strokeWidth="5" strokeLinecap="round">
        <line x1="240" y1="20" x2="240" y2="62" />
        <line x1="150" y1="42" x2="176" y2="78" />
        <line x1="330" y1="42" x2="304" y2="78" />
        <line x1="82" y1="104" x2="124" y2="118" />
        <line x1="398" y1="104" x2="356" y2="118" />
      </g>
      <path d="M180 140a60 60 0 0 1 120 0z" fill="var(--ocre)" />
      <path d="M0 250 L90 150 L150 208 L230 120 L330 214 L400 160 L480 240 L480 340 L0 340Z" fill="var(--vino)" />
      <path d="M0 280 L70 214 L140 262 L220 190 L310 268 L390 214 L480 280 L480 340 L0 340Z" fill="var(--vino-700)" />
      <path d="M0 310 L120 264 L260 300 L380 262 L480 304 L480 340 L0 340Z" fill="var(--ocre-700)" />
      <g fill="var(--agave)">
        <path d="M60 330 C48 300 44 280 58 252 C66 280 72 300 60 330Z" />
        <path d="M60 330 C40 308 26 292 20 266 C42 282 56 300 60 330Z" />
        <path d="M60 330 C80 308 94 292 100 266 C78 282 64 300 60 330Z" />
      </g>
      <g fill="none" stroke="var(--crema)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="300" cy="300" r="26" />
        <circle cx="400" cy="300" r="26" />
        <path d="M300 300 L340 256 L400 300 M340 256 L330 242 M322 242 L340 242" />
      </g>
    </svg>
  );
}
