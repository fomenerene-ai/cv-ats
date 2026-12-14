/** Décor de l'accueil, indépendant du document et de son aperçu. */
export function IllustrationCv() {
  return (
    <svg viewBox="0 0 420 300" aria-hidden="true" className="w-full max-w-[410px]">
      <defs>
        <linearGradient id="feuille" x2="0.85" y2="1">
          <stop stopColor="#987eff" />
          <stop offset="1" stopColor="#4f31c4" />
        </linearGradient>
        <linearGradient id="pastille" x2="0.8" y2="1">
          <stop stopColor="#46d8bb" />
          <stop offset="1" stopColor="#00846f" />
        </linearGradient>
        <pattern id="points" width="11" height="11" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.25" fill="#9283de" />
        </pattern>
      </defs>
      <ellipse
        cx="211"
        cy="153"
        rx="191"
        ry="80"
        transform="rotate(-18 211 153)"
        fill="none"
        stroke="#fff"
        strokeWidth="2"
      />
      <path d="M56 178h90v70H56zM290 47h70v57h-70z" fill="url(#points)" />
      <path
        d="M76 46q2 17 17 18-15 1-17 18-2-17-17-18 15-1 17-18M346 207q2 13 13 14-11 1-13 14-2-13-13-14 11-1 13-14"
        fill="#8266ef"
      />
      <circle cx="102" cy="245" r="5" fill="#24b99c" />
      <circle cx="362" cy="110" r="5" fill="#987aff" />
      <g className="drop-shadow-[0_12px_12px_#37219129]">
        <rect
          x="119"
          y="46"
          width="174"
          height="221"
          rx="14"
          transform="rotate(-12 206 156)"
          fill="url(#feuille)"
        />
        <g transform="rotate(7 215 145)" strokeLinecap="round">
          <rect x="132" y="25" width="178" height="235" rx="13" fill="#c6baff" />
          <rect x="128" y="20" width="178" height="235" rx="13" fill="white" />
          <circle cx="167" cy="59" r="21" fill="#eeeaff" />
          <circle cx="167" cy="53" r="7" fill="#8061eb" />
          <path d="M154 71a13 11 0 0 1 26 0" fill="#8061eb" />
          <path d="M202 52h77" stroke="#302562" strokeWidth="9" />
          <path d="M201 68h46" stroke="#a49ada" strokeWidth="6" />
          <path d="M148 91h138" stroke="#e2e0f6" strokeWidth="2" />
          <path d="M150 109h61m-61 55h43m-43 50h53" stroke="#7351dd" strokeWidth="6" />
          <path
            d="M150 123h131m-131 11h114m-114 11h89m-89 33h128m-128 11h87m-87 39h113"
            stroke="#d7d9ec"
            strokeWidth="5"
          />
        </g>
      </g>
      <g transform="rotate(-6 110 147)" className="drop-shadow-[0_7px_10px_#38269430]">
        <rect x="42" y="109" width="122" height="81" rx="12" fill="white" />
        {[129, 149, 169].map((y, i) => (
          <g key={y} transform={`translate(62 ${y})`}>
            <circle r="8" fill="#cef5e8" />
            <path
              d="m-4 0 3 3 5-6"
              fill="none"
              stroke="#00856d"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <rect x="16" y="-2.5" width={[68, 48, 59][i]} height="5" rx="2.5" fill="#9890ca" />
          </g>
        ))}
      </g>
      <g className="drop-shadow-[0_9px_12px_#35276333]">
        <circle cx="305" cy="177" r="42" fill="#fff" />
        <circle cx="305" cy="177" r="35" fill="url(#pastille)" />
        <path
          d="m289 177 11 11 22-24"
          stroke="white"
          strokeWidth="7"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </g>
    </svg>
  );
}

export function VignetteCv() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 50 64"
      className="w-10 shrink-0 rounded-md shadow-sm sm:w-12"
    >
      <rect x=".5" y=".5" width="49" height="63" rx="5" stroke="#d9d7ec" fill="white" />
      <path d="M7 10h25M7 24h15M7 42h19" stroke="currentColor" strokeWidth="3" />
      <path d="M7 16h21M7 30h36M7 35h29M7 48h36M7 53h27" stroke="#c1c3de" strokeWidth="2" />
    </svg>
  );
}
