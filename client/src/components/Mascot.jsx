const INK = '#1B1035';

// Chilly, the coin. Face changes with the budget mood; eyes can follow the cursor, and he can cover them (shy).
export default function Mascot({ mood = 'chill', size = 120, still = false, look = { x: 0, y: 0 }, shy = false }) {
  const happyEyes = (
    <>
      <ellipse cx="46" cy="56" rx="5" ry="7" fill={INK} /><ellipse cx="74" cy="56" rx="5" ry="7" fill={INK} />
      <circle cx="48" cy="53" r="1.8" fill="#fff" /><circle cx="76" cy="53" r="1.8" fill="#fff" />
    </>
  );
  const cheeks = (
    <>
      <circle cx="33" cy="70" r="6" fill="#FF8AC8" opacity=".85" /><circle cx="87" cy="70" r="6" fill="#FF8AC8" opacity=".85" />
    </>
  );
  const eyes = {
    chill: happyEyes,
    ok: happyEyes,
    stress: (
      <>
        <circle cx="46" cy="56" r="8" fill="#fff" stroke={INK} strokeWidth="3" /><circle cx="74" cy="56" r="8" fill="#fff" stroke={INK} strokeWidth="3" />
        <circle cx="47" cy="58" r="3" fill={INK} /><circle cx="73" cy="58" r="3" fill={INK} />
      </>
    ),
    broke: <path d="M39 49 l14 14 M53 49 l-14 14 M67 49 l14 14 M81 49 l-14 14" stroke={INK} strokeWidth="4" strokeLinecap="round" />,
  }[mood];
  const rest = {
    chill: (<>{cheeks}<path d="M44 74 Q60 92 76 74" fill="#fff" stroke={INK} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" /></>),
    ok: (<>{cheeks}<path d="M48 77 Q60 84 72 77" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" /></>),
    stress: (
      <>
        <path d="M35 42 L54 47 M85 42 L66 47" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
        <path d="M45 82 Q52 74 60 82 T75 82" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
        <path d="M98 26 q9 13 0 20 q-9 -7 0 -20z" fill="#7CC8FF" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      </>
    ),
    broke: (
      <>
        <path d="M45 86 Q60 70 75 86" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
        <path d="M36 70 q5 8 0 12 q-5 -4 0 -12z M84 70 q5 8 0 12 q-5 -4 0 -12z" fill="#7CC8FF" stroke={INK} strokeWidth="2" />
      </>
    ),
  }[mood];

  return (
    <svg className={`mascot ${still ? 'still' : ''}`} width={size} height={size} viewBox="0 0 120 120" role="img" aria-label={`Chilly the coin, looking ${mood}`}>
      <ellipse cx="60" cy="113" rx="30" ry="4.5" fill={INK} opacity=".2" />
      <g className="mascot-body">
        <path d="M54 18 q-6 -12 4 -14 M62 17 q4 -9 12 -7" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
        <circle cx="60" cy="62" r="46" fill="#FFE14D" stroke={INK} strokeWidth="4" />
        <circle cx="60" cy="62" r="38" fill="none" stroke={INK} strokeOpacity=".2" strokeWidth="3" strokeDasharray="2 7" strokeLinecap="round" />
        <g style={{ transform: `translate(${look.x}px, ${look.y}px)`, transition: 'transform 0.12s ease-out' }}>{eyes}</g>
        {rest}
        {shy && (
          <g>
            <circle cx="44" cy="58" r="13" fill="#FFB84A" stroke={INK} strokeWidth="3.5" /><circle cx="76" cy="58" r="13" fill="#FFB84A" stroke={INK} strokeWidth="3.5" />
            <path d="M38 54 q6 -4 12 0 M70 54 q6 -4 12 0" fill="none" stroke={INK} strokeOpacity=".35" strokeWidth="2.5" strokeLinecap="round" />
          </g>
        )}
        {mood === 'chill' && !shy && <path d="M101 20 l2.5 7 7 2.5 -7 2.5 -2.5 7 -2.5 -7 -7 -2.5 7 -2.5z" fill="#fff" stroke={INK} strokeWidth="2" strokeLinejoin="round" />}
      </g>
    </svg>
  );
}
