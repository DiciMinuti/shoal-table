/** A screen-printed dawn. Keeping the sun independent of the landscape lets the
 * skyline stretch to the viewport while the disc and the village stay in scale. */
export function Dawn() {
  return (
    <div className="dawn" aria-hidden="true">
      <div className="sun" />
      <svg className="haze" viewBox="0 0 1800 1000" preserveAspectRatio="none">
        <path
          fill="#ffe5a0"
          d="M75 132l440 -1 -220 9z M193 145h224l-132 5z M1070 229l364 -5 233 5 -328 5z M1280 242l255 -4 -161 9z M508 302l241 -1 -159 5z"
        />
      </svg>
      <svg className="birds" viewBox="0 0 170 100" fill="currentColor">
        <path d="M31 34Q45 30 55 42Q63 30 78 30Q64 34 56 50Q47 37 31 34Z" />
        <path d="M89 69Q103 66 109 74Q117 66 125 67Q114 72 109 81Q103 72 89 69Z" />
        <path d="M0 64Q8 62 15 69Q21 61 29 62Q20 65 15 74Q10 67 0 64Z" />
      </svg>
      <svg className="ranges" viewBox="0 0 1800 1000" preserveAspectRatio="none">
        <defs>
          <linearGradient id="mist" x1="0" x2="0" y1="0" y2="1">
            <stop stopColor="#ff8d38" />
            <stop offset="1" stopColor="#fcb347" />
          </linearGradient>
          <linearGradient id="water" x1="0" x2="0" y1="0" y2="1">
            <stop stopColor="#ffcf62" />
            <stop offset="1" stopColor="#ed7030" />
          </linearGradient>
          <linearGradient id="field" x1="0" x2="0" y1="0" y2="1">
            <stop stopColor="#a52521" />
            <stop offset="1" stopColor="#721429" />
          </linearGradient>
        </defs>
        <path
          fill="url(#mist)"
          d="M0 275L167 176L297 264L402 217L471 263L513 253L620 321L652 315L710 349L744 341L817 375L958 370L1068 309L1092 315L1194 249L1264 272L1438 144L1496 216L1526 204L1712 311L1800 240V458H0Z"
        />
        <path
          fill="#ffb951"
          d="M1194 249L1438 144L1312 279L1348 227L1303 258L1296 243L1252 269Z"
          opacity=".65"
        />
        <path
          fill="#f3712f"
          d="M0 156L91 224L130 216L282 302L329 298L515 369L584 349L656 373L775 389L951 389L1127 330L1163 336L1274 300L1351 315L1527 228L1577 239L1699 179L1800 211V450H0Z"
        />
        <path
          fill="#e6552a"
          d="M0 264Q38 277 135 314L222 314L353 370L538 393L791 403H1090Q1292 354 1353 349Q1453 332 1509 306L1532 315L1722 274L1800 244V459H0Z"
        />
        <path fill="url(#water)" d="M0 391H1800V554H0Z" />
        <g fill="#fff49c" className="shimmer">
          <path d="M708 391h369l-94 5H796z M784 402h229l-65 5H822z M832 411h193l-93 5Z M779 421h181l-86 6Z M857 430h144l-81 4z M802 441h144l-35 5z M850 453h118l-93 6z M823 467h124l-56 4z" />
          <path d="M633 409h112l-57 3z M1060 407h124l-73 3z M988 423h101l-56 3z M714 436h87l-36 3z" />
        </g>
        <path
          fill="#d53e23"
          d="M0 294Q248 330 369 392Q459 415 677 430L568 439L738 453L828 489H0Z M1800 291Q1651 306 1450 356Q1320 394 1197 409L1152 415L1271 419L1077 454L965 487H1800Z"
        />
        <path fill="#b73023" d="M0 349Q313 359 696 494Q940 528 1260 439Q1610 338 1800 377V766H0Z" />
        <path fill="#ed6a25" d="M0 556C436 393 750 484 1037 547S1461 646 1800 580V791H0Z" />
        <path fill="#f49024" d="M0 537C343 398 694 448 891 543C574 455 260 555 0 671Z" />
        <path fill="url(#field)" d="M1800 430C1356 421 1043 522 803 652Q465 810 0 757V1000H1800Z" />
        <path fill="#771827" d="M0 567Q432 521 1044 805L1458 1000H0Z" />
        <path fill="#8d1c20" d="M1800 554C1491 563 1382 663 1061 753L1412 999H1800Z" />
        <path fill="#4d1421" d="M0 740Q449 613 1003 921L1280 1000H0Z" />
        <path fill="#351421" d="M1800 705C1518 707 1352 772 1060 897Q857 975 518 1000H1800Z" />
      </svg>
      <svg className="village" viewBox="0 0 200 98" fill="currentColor">
        <path d="M-65 112Q90 73 200 75V99H-65Z" />
        <path d="M79 90V58L100 37L126 60V92Z" />
        <path d="M100 37H138L161 60H119Z M121 58H157V93H121Z" />
        <path d="M135 44V29H143V50Z M57 91V73L70 61H87L99 74V91Z" />
        <path fill="#ffc756" d="M92 78V67Q97 62 102 67V78ZM116 69H123V77H116ZM135 69H142V77H135Z" />
        <path d="M38 88Q18 78 37 3Q55 77 40 88Z M16 90Q1 82 15 36Q30 79 16 90Z M174 91Q161 82 174 22Q189 81 174 91Z M193 92Q181 84 193 44Q205 91 193 92Z" />
      </svg>
      <svg className="wheat" viewBox="0 0 328 275">
        <defs>
          <g id="ear">
            <path d="M-1 0Q-4 -92 0 -208Q4 -88 1 0Z M0 -133Q-25 -148 -17 -163Q1 -151 0 -133 M0 -153Q-22 -169 -16 -184Q-1 -175 0 -153 M0 -174Q-20 -190 -14 -206Q0 -195 0 -174 M0 -195Q-10 -211 0 -231Q10 -212 0 -195 M0 -144Q0 -162 17 -174Q24 -159 0 -144 M0 -165Q0 -182 16 -195Q21 -179 0 -165 M0 -186Q1 -202 12 -212Q16 -199 0 -186M0 -43Q-4 -82 -38 -119Q-22 -81 0 -43 M0 -80Q18 -116 41 -124Q16 -104 0 -80Z" />
          </g>
        </defs>
        <g fill="#351421">
          <use href="#ear" transform="translate(88 284) rotate(-17) scale(1.14)" />
          <use href="#ear" transform="translate(127 280) rotate(8) scale(.93)" />
          <use href="#ear" transform="translate(64 310) rotate(27) scale(.77)" />
          <use href="#ear" transform="translate(164 286) rotate(35) scale(.8)" />
          <use href="#ear" transform="translate(30 319) rotate(-2) scale(.92)" />
        </g>
      </svg>
      <div className="paper-grain" />
    </div>
  )
}
