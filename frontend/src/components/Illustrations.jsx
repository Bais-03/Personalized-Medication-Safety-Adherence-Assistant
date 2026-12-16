// Hand-built SVG illustrations. No external image requests, so they never break offline.

export function Capsule({ size = 54, a = '#0F766E', b = '#fff', rot = -40, style, className }) {
  return (
    <svg className={className} style={style} width={size} height={size} viewBox="0 0 60 60" aria-hidden="true">
      <g transform={`rotate(${rot} 30 30)`}>
        <rect x="6" y="18" width="48" height="24" rx="12" fill={b} stroke={a} strokeWidth="2" />
        <path d="M30 18h12a12 12 0 010 24H30z" fill={a} />
        <rect x="12" y="22" width="14" height="4" rx="2" fill="#fff" opacity=".55" />
      </g>
    </svg>
  )
}
export function Tablet({ size = 54, fill = '#7DD3FC', stroke = '#0369A1', style, className }) {
  return (
    <svg className={className} style={style} width={size} height={size} viewBox="0 0 60 60" aria-hidden="true">
      <circle cx="30" cy="30" r="20" fill={fill} stroke={stroke} strokeWidth="2" />
      <path d="M12 30h36" stroke={stroke} strokeWidth="2" />
      <path d="M20 21a14 14 0 018-5" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".6" fill="none" />
    </svg>
  )
}

// Pharmacy-shelf scene used in the About section.
export function ShelfScene() {
  return (
    <svg viewBox="0 0 520 440" className="scene" role="img" aria-label="Illustration of a medicine cabinet with a protective shield">
      <defs>
        <linearGradient id="sc-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="var(--scene-a)" /><stop offset="1" stopColor="var(--scene-b)" /></linearGradient>
        <linearGradient id="sc-shield" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#14B8A6" /><stop offset="1" stopColor="#0F766E" /></linearGradient>
      </defs>
      <rect width="520" height="440" rx="28" fill="url(#sc-bg)" />
      {/* grid */}
      <g stroke="var(--scene-line)" strokeWidth="1" opacity=".5">
        {Array.from({ length: 9 }).map((_, i) => <line key={'v' + i} x1={60 * i + 20} y1="0" x2={60 * i + 20} y2="440" />)}
        {Array.from({ length: 8 }).map((_, i) => <line key={'h' + i} x1="0" y1={60 * i + 20} x2="520" y2={60 * i + 20} />)}
      </g>
      {/* cabinet */}
      <rect x="60" y="60" width="260" height="320" rx="16" fill="var(--scene-cab)" stroke="var(--scene-edge)" strokeWidth="3" />
      <rect x="76" y="76" width="228" height="288" rx="10" fill="var(--scene-inner)" />
      <rect x="76" y="168" width="228" height="8" fill="var(--scene-edge)" opacity=".5" />
      <rect x="76" y="268" width="228" height="8" fill="var(--scene-edge)" opacity=".5" />
      {/* bottles shelf 1 */}
      <g>
        <rect x="94" y="110" width="40" height="58" rx="7" fill="#F59E0B" /><rect x="97" y="100" width="34" height="14" rx="4" fill="#fff" /><rect x="100" y="128" width="28" height="22" rx="3" fill="#fff" opacity=".9" />
        <rect x="146" y="124" width="34" height="44" rx="7" fill="#0EA5E9" /><rect x="149" y="116" width="28" height="12" rx="4" fill="#fff" /><rect x="152" y="138" width="22" height="16" rx="3" fill="#fff" opacity=".9" />
        <rect x="194" y="98" width="44" height="70" rx="8" fill="#0F766E" /><rect x="198" y="88" width="36" height="14" rx="4" fill="#fff" /><rect x="202" y="120" width="28" height="30" rx="3" fill="#fff" opacity=".9" />
        <rect x="252" y="130" width="36" height="38" rx="7" fill="#F87171" /><rect x="255" y="122" width="30" height="12" rx="4" fill="#fff" />
      </g>
      {/* shelf 2: blister packs */}
      <g>
        <rect x="96" y="196" width="80" height="62" rx="8" fill="#E2E8F0" stroke="#94A3B8" />
        {[0, 1, 2, 3].map((r) => [0, 1, 2].map((c) => <circle key={r + '-' + c} cx={112 + c * 24} cy={208 + r * 13} r="5" fill={(r + c) % 3 === 0 ? '#2DD4BF' : '#fff'} stroke="#94A3B8" />))}
        <rect x="190" y="206" width="96" height="46" rx="8" fill="#fff" stroke="#CBD5E1" />
        <rect x="200" y="216" width="50" height="6" rx="3" fill="#0F766E" /><rect x="200" y="230" width="72" height="5" rx="2.5" fill="#CBD5E1" /><rect x="200" y="241" width="40" height="5" rx="2.5" fill="#CBD5E1" />
      </g>
      {/* shelf 3: pill organiser */}
      <g>
        <rect x="92" y="294" width="196" height="56" rx="10" fill="#fff" stroke="#CBD5E1" />
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
          <g key={i}><rect x={98 + i * 27} y="300" width="23" height="44" rx="5" fill={i < 4 ? '#CCFBF1' : '#F1F5F9'} stroke="#99F6E4" /><text x={109.5 + i * 27} y="316" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0F766E" fontFamily="Inter, sans-serif">{d}</text>
            {i < 4 && <circle cx={109.5 + i * 27} cy="332" r="5" fill="#0F766E" />}</g>
        ))}
      </g>
      {/* shield card */}
      <g className="float-a">
        <rect x="318" y="120" width="170" height="190" rx="22" fill="var(--scene-card)" stroke="var(--scene-edge)" strokeWidth="2" />
        <path d="M403 148l46 17v38c0 32-20 52-46 60-26-8-46-28-46-60v-38z" fill="url(#sc-shield)" />
        <path d="M382 205l16 16 30-33" stroke="#fff" strokeWidth="9" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="340" y="272" width="126" height="8" rx="4" fill="var(--scene-line)" /><rect x="340" y="288" width="84" height="8" rx="4" fill="var(--scene-line)" />
      </g>
      <g className="float-b"><circle cx="470" cy="90" r="26" fill="#FDE68A" /><path d="M470 77v26M457 90h26" stroke="#B45309" strokeWidth="6" strokeLinecap="round" /></g>
      <g transform="translate(330 330) scale(1.1)" className="float-c"><rect x="0" y="0" width="120" height="56" rx="14" fill="var(--scene-card)" stroke="var(--scene-edge)" /><circle cx="26" cy="28" r="12" fill="#FCD34D" /><path d="M26 22v7l4 3" stroke="#92400E" strokeWidth="2.5" fill="none" strokeLinecap="round" /><rect x="46" y="18" width="56" height="6" rx="3" fill="var(--scene-line)" /><rect x="46" y="32" width="38" height="6" rx="3" fill="var(--scene-line)" /></g>
    </svg>
  )
}

// Two phones + dashed line, for the Care Circle section.
export function CircleScene() {
  return (
    <svg viewBox="0 0 520 420" className="scene" role="img" aria-label="A patient and a caregiver connected through the Care Circle">
      <defs><linearGradient id="cs-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="var(--scene-a)" /><stop offset="1" stopColor="var(--scene-b)" /></linearGradient></defs>
      <rect width="520" height="420" rx="28" fill="url(#cs-bg)" />
      <g stroke="var(--scene-line)" opacity=".45"><circle cx="260" cy="210" r="70" fill="none" /><circle cx="260" cy="210" r="130" fill="none" /><circle cx="260" cy="210" r="190" fill="none" /></g>
      {/* patient */}
      <g transform="translate(50 120)">
        <circle cx="60" cy="40" r="32" fill="#0F766E" /><circle cx="60" cy="34" r="13" fill="#CCFBF1" /><path d="M36 62a26 20 0 0148 0" fill="#CCFBF1" />
        <rect x="8" y="88" width="104" height="92" rx="14" fill="var(--scene-card)" stroke="var(--scene-edge)" strokeWidth="2" />
        <rect x="20" y="102" width="52" height="7" rx="3.5" fill="#0F766E" /><rect x="20" y="118" width="80" height="6" rx="3" fill="var(--scene-line)" />
        <rect x="20" y="136" width="80" height="26" rx="8" fill="#FEF3C7" /><text x="60" y="153" textAnchor="middle" fontSize="11" fontWeight="700" fill="#B45309" fontFamily="Inter, sans-serif">Dose due 13:00</text>
      </g>
      {/* caregiver */}
      <g transform="translate(350 120)">
        <circle cx="60" cy="40" r="32" fill="#0369A1" /><circle cx="60" cy="34" r="13" fill="#E0F2FE" /><path d="M36 62a26 20 0 0148 0" fill="#E0F2FE" />
        <rect x="8" y="88" width="104" height="92" rx="14" fill="var(--scene-card)" stroke="var(--scene-edge)" strokeWidth="2" />
        <rect x="20" y="102" width="40" height="7" rx="3.5" fill="#0369A1" /><rect x="20" y="118" width="80" height="6" rx="3" fill="var(--scene-line)" />
        <rect x="20" y="136" width="80" height="26" rx="8" fill="#DCFCE7" /><text x="60" y="153" textAnchor="middle" fontSize="11" fontWeight="700" fill="#15803D" fontFamily="Inter, sans-serif">All taken today</text>
      </g>
      <path d="M180 250 C 230 300, 290 300, 340 250" stroke="#0F766E" strokeWidth="3" strokeDasharray="7 8" fill="none" className="dash-flow" />
      <circle r="8" fill="#F59E0B"><animateMotion dur="3.2s" repeatCount="indefinite" path="M180 250 C 230 300, 290 300, 340 250" /></circle>
      <g transform="translate(180 322)"><rect width="160" height="44" rx="14" fill="var(--scene-card)" stroke="var(--scene-edge)" /><circle cx="26" cy="22" r="10" fill="#FCD34D" /><path d="M26 16v7" stroke="#92400E" strokeWidth="2.5" strokeLinecap="round" /><text x="46" y="27" fontSize="12" fontWeight="700" fill="var(--scene-text)" fontFamily="Inter, sans-serif">Gentle check-in sent</text></g>
    </svg>
  )
}
