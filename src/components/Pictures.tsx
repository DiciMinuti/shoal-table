/** Small, shared illustrations. All menus begin with one physical object. */
export function Picture({ kind }: { kind: 'rules' | 'print' | 'join' }) {
  return (
    <svg className="story-picture" viewBox="0 0 260 155" aria-hidden="true">
      <circle cx="130" cy="73" r="67" fill="#ffce55" />
      <circle cx="130" cy="71" r="47" fill="#ffea91" />
      <path
        fill="#d8531c"
        d="M37 33Q50 29 60 41Q68 29 84 32Q65 34 60 48Q52 36 37 33ZM20 55Q29 53 34 59Q39 53 48 53Q38 56 34 64Q28 56 20 55Z"
      />
      <path fill="#f09922" d="M169 30L241 28L203 34ZM195 40L232 39L204 43Z" />
      <ellipse cx="130" cy="136" rx="105" ry="9" fill="#93371b" opacity=".16" />
      {kind === 'rules' ? (
        <>
          <path
            d="M16 59Q72 44 130 69Q184 45 244 59L251 136Q193 122 130 148Q64 123 9 136Z"
            fill="#8b1e19"
          />
          <path
            d="M22 51Q84 39 130 64Q177 38 238 51L244 128Q196 116 130 141Q71 117 16 128Z"
            fill="#eda94c"
          />
          <path d="M27 44Q91 32 130 61L130 135Q92 108 21 122Z" fill="#fffdf2" />
          <path d="M233 44Q181 32 130 61L130 135Q180 108 239 122Z" fill="#fff7d9" />
          <path d="M110 51L130 61L130 135L111 124Z" fill="#ffdf97" />
          <path d="M130 61L146 53L146 126L130 135Z" fill="#ffecb9" />
          <circle cx="67" cy="72" r="15" fill="#ffbb27" />
          <path d="M35 87L53 73L70 84L84 71L106 89V104Q70 98 34 106Z" fill="#f6841a" />
          <path d="M34 94Q78 96 107 82V108Q80 99 34 107Z" fill="#a92613" />
          <path
            d="M158 66Q191 53 220 58M158 78Q191 65 220 70M158 90Q184 79 207 81"
            stroke="#cd833d"
            strokeWidth="4"
            fill="none"
            strokeLinecap="round"
          />
          <path d="M179 106L181 141L191 133L201 139L199 102Z" fill="#ad2715" />
        </>
      ) : kind === 'print' ? (
        <>
          <path d="M16 89L80 57L144 89V124L80 151L16 123Z" fill="#9d2715" />
          <path d="M16 89L80 56L144 89L80 120Z" fill="#ea5d19" />
          <path d="M80 120V151L16 123V89Z" fill="#c33d15" />
          <path d="M115 95L147 68H206L240 95V114L207 140H148L115 114Z" fill="#813321" />
          <path d="M115 95L147 68H206L240 95L206 121H147Z" fill="#ffad23" />
          {[151, 178, 202].map((x, i) => (
            <g key={x} transform={'translate(' + x + ' ' + (96 + i * 2) + ')'}>
              <path d="M-3 -18H3V5H-3Z" fill="#812d1a" />
              <path d="M0 -63L-17 -12H17Z" fill="#27443a" />
              <path d="M0 -63L-17 -12H0Z" fill="#497055" />
            </g>
          ))}
          <path d="M48 54L68 29L112 40L126 65V83L99 97L48 82Z" fill="#ffedba" />
          <path d="M48 54L67 29L112 40L96 67Z" fill="#9e211c" />
          <path d="M96 67L112 40L126 65V83L96 97Z" fill="#eda03b" />
          <path d="M105 91L105 69L115 65V87Z" fill="#8b241a" />
        </>
      ) : (
        [
          [27, 127, 0.77, '#db6715'],
          [154, 130, 0.86, '#327072'],
          [75, 154, 1.14, '#bf2917'],
        ].map(([x, y, s, color], i) => (
          <g key={i} transform={'translate(' + x + ' ' + y + ') scale(' + s + ')'}>
            <path d="M0 -55L23 -94L71 -83L95 -55V-22L50 -5L0 -21Z" fill={String(color)} />
            <path d="M0 -55L23 -94L71 -83L50 -40Z" fill="white" opacity=".24" />
            <path d="M50 -40L71 -83L95 -55V-22L50 -5Z" fill="#4a1721" opacity=".35" />
            <path d="M66 -11V-41L80 -46V-16Z" fill="#ffd46a" />
          </g>
        ))
      )}
    </svg>
  )
}
