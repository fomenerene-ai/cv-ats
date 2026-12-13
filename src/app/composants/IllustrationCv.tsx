/** Illustration décorative de l'état vide, indépendante du rendu du document. */
export function IllustrationCv() {
  return (
    <svg viewBox="0 0 480 380" aria-hidden="true" className="w-full max-w-[470px]">
      <defs>
        <pattern id="points" width="13" height="13" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.25" fill="#809ff7" />
        </pattern>
        <linearGradient id="dossier" x2="1" y2="1">
          <stop stopColor="#648bff" />
          <stop offset="1" stopColor="#214acc" />
        </linearGradient>
      </defs>
      <circle cx="241" cy="188" r="158" fill="#dbe6ff" />
      <circle cx="241" cy="188" r="182" stroke="#bccffa" strokeDasharray="5 6" fill="none" />
      <path d="M37 200h89v89H37zM331 59h87v77h-87z" fill="url(#points)" />
      <g transform="rotate(-11 230 193)">
        <rect x="126" y="58" width="201" height="264" rx="14" fill="url(#dossier)" />
      </g>
      <g transform="rotate(7 250 190)" className="drop-shadow-[0_12px_14px_#23479d30]">
        <rect x="149" y="53" width="201" height="271" rx="13" fill="#bfd2ff" />
        <rect x="140" y="47" width="201" height="271" rx="12" fill="white" stroke="#cbdbff" />
        <rect x="162" y="73" width="43" height="43" rx="12" fill="#e6edff" />
        <circle cx="183" cy="87" r="7" fill="#648aff" />
        <path d="M170 108a13 12 0 0 1 26 0" fill="#648aff" />
        <path d="M220 84h86" stroke="#213e81" strokeWidth="9" strokeLinecap="round" />
        <path
          d="M220 101h55M164 272h105M164 285h85"
          stroke="#c4d2ec"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path d="M162 132h155" stroke="#dae2f2" strokeWidth="2" />
        {[151, 209].map((y) => (
          <g key={y} transform={`translate(165 ${y})`} strokeLinecap="round">
            <path d="M0 0h62" stroke="#345fe2" strokeWidth="6" />
            <path d="M0 15h145M0 27h126M0 39h102" stroke="#d3ddf2" strokeWidth="5" />
          </g>
        ))}
      </g>
      <g transform="translate(331 233) rotate(-8)" className="drop-shadow-[0_10px_9px_#13347b30]">
        <path d="M29 30l45 48" stroke="#183778" strokeWidth="19" strokeLinecap="round" />
        <circle r="52" fill="#fff" stroke="#244ebf" strokeWidth="9" />
        <circle r="38" fill="#dcf8f2" />
        <path
          d="m-18 0 12 12 25-26"
          stroke="#009575"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="8"
        />
      </g>
      <path
        d="M82 88q2 19 20 21-18 2-20 21-3-19-20-21 17-2 20-21M390 142q1 14 14 15-13 2-14 16-2-14-15-16 13-1 15-15"
        fill="#3c65df"
      />
      <circle cx="93" cy="310" r="6" fill="#17b995" />
      <circle cx="398" cy="83" r="5" fill="#829df8" />
    </svg>
  );
}
