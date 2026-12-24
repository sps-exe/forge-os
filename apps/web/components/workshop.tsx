'use client'

import { useEffect, useRef, useState } from 'react'

const TIP = 850
const HILT = 1065
const SPARKS = [
  [-70, -40],
  [-45, -75],
  [-10, -90],
  [30, -80],
  [60, -50],
  [80, -20],
] as const
const BRICKS = [
  [40, 60],
  [130, 96],
  [430, 40],
  [520, 76],
  [560, 200],
  [470, 236],
  [60, 260],
  [1190, 60],
  [1240, 130],
  [1500, 40],
  [1600, 230],
  [1690, 266],
  [1210, 220],
  [590, 24],
  [1680, 110],
] as const

function fireSize(streak: number) {
  if (streak >= 7) return 1
  if (streak >= 3) return 0.75
  return streak ? 0.5 : 0
}

/**
 * The forge. Each finished task turns one piece of the hot bar into blade, the fire grows with the
 * streak, and every day practised this week hangs on the wall.
 */
export function Workshop({
  done,
  total,
  streak,
  week,
}: {
  done: number
  total: number
  streak: number
  week?: { label: string; active: boolean; today: boolean }[]
}) {
  const before = useRef<number | null>(null)
  const [strikes, setStrikes] = useState(0)
  useEffect(() => {
    if (!total) return
    if (before.current !== null && done > before.current) setStrikes((n) => n + 1)
    before.current = done
  }, [done, total])

  const share = total ? done / total : 0
  const edge = HILT - (HILT - TIP) * share

  return (
    <svg
      viewBox="0 0 1760 420"
      preserveAspectRatio="xMidYMax slice"
      className="bg-brick -mb-px block h-[clamp(240px,28vw,460px)] w-full"
      role="img"
      aria-label={`A forge. Today's blade is ${done} of ${total} pieces finished. The fire has burned for ${streak} ${streak === 1 ? 'day' : 'days'}.`}
    >
      {BRICKS.map(([x, y]) => (
        <rect key={`${x} ${y}`} x={x} y={y} width="74" height="26" rx="4" fill="#7c2826" />
      ))}

      {/* Window and tools at the sides, which only wide screens show */}
      <rect x="230" y="70" width="170" height="170" rx="6" fill="#23161a" />
      <path
        d="M242 82h67v67h-67zM321 82h67v67h-67zM242 161h67v67h-67zM321 161h67v67h-67z"
        fill="#ffe08a"
      />
      <rect x="218" y="236" width="194" height="16" rx="4" fill="#a9602f" />
      <path d="M96 290h130l-12 90H108z" fill="#a9602f" />
      <path d="M128 290v-70h14v70zM172 290v-96h14v96z" fill="#84949b" />
      <path d="M92 306h138v12H92zM102 350h118v12H102z" fill="#23161a" />
      <rect x="1330" y="70" width="330" height="12" rx="4" fill="#23161a" />
      <path d="M1374 82h10v112h-10z" fill="#a9602f" />
      <path d="M1348 184h62v34h-62z" fill="#23161a" />
      <path d="M1478 82h8v58l24 76h-11l-17-56-17 56h-11l24-76z" fill="#84949b" />
      <path
        d="M1590 90c-34 0-50 34-42 70l12 44h16l-10-46c-6-28 4-50 24-50s30 22 24 50l-10 46h16l12-44c8-36-8-70-42-70z"
        fill="#84949b"
      />
      <path
        d="M1400 380l12-36h92l12 36zM1530 380l12-36h92l12 36zM1466 340l12-36h92l12 36z"
        fill="#84949b"
      />

      <rect x="668" y="0" width="94" height="160" fill="#5a1d1f" />
      <path d="M625 380V226a90 90 0 0 1 180 0v154z" fill="#5a1d1f" />
      <path d="M649 380V230a66 66 0 0 1 132 0v150z" fill="#23161a" />
      <g className="fire" style={{ transform: `scale(${fireSize(streak)})` }}>
        <path
          d="M715 212c8 40 54 58 54 112 0 26-10 40-18 48h-72c-10-10-18-26-18-46 0-38 22-44 26-74 10 8 16 18 18 28 8-16 12-40 10-68z"
          fill="#f0562b"
        />
        <path
          d="M717 272c4 26 32 36 32 66 0 16-6 26-12 34h-46c-6-8-10-18-10-30 0-24 14-28 18-46 6 6 10 12 10 18 6-10 8-26 8-42z"
          fill="#ffb020"
        />
        <path
          d="M715 322c2 14 16 20 16 34 0 8-2 12-6 16h-22c-4-4-6-10-6-16 0-14 16-18 18-34z"
          fill="#ffe08a"
        />
      </g>
      <g fill={streak ? '#f0562b' : '#84949b'}>
        <circle cx="676" cy="370" r="13" />
        <circle cx="702" cy="374" r="13" />
        <circle cx="730" cy="374" r="14" />
        <circle cx="756" cy="370" r="12" />
      </g>

      {week && (
        <g>
          <rect x="832" y="44" width="298" height="12" rx="4" fill="#23161a" />
          {week.map((day, i) => {
            const x = 855 + i * 42
            return (
              <g key={i}>
                <path d={`M${x} 56v12`} stroke="#23161a" strokeWidth="5" />
                {day.active && (
                  <>
                    <path d={`M${x - 3} 66h6v14h-6z`} fill="#a9602f" />
                    <path d={`M${x - 11} 80h22v5h-22z`} fill="#ffb020" />
                    <path d={`M${x - 6} 85h12v42l-6 12-6-12z`} fill="#ccd6d9" />
                    <path d={`M${x} 85h6v42l-6 12z`} fill="#84949b" />
                  </>
                )}
                {day.today && (
                  <rect x={x - 17} y="146" width="34" height="30" rx="5" fill="#ffc93c" />
                )}
                <text
                  x={x}
                  y="168"
                  textAnchor="middle"
                  fontSize="21"
                  fontWeight="700"
                  fill={day.today ? '#23161a' : '#ffe08a'}
                >
                  {day.label}
                </text>
              </g>
            )
          })}
        </g>
      )}

      <path
        d="M842 290h262v28h-50c-28 6-34 20-26 36h34v26H890v-26h34c8-18 0-32-32-36-26-4-42-12-50-28z"
        fill="#23161a"
      />
      <path d="M842 290h262v8H845z" fill="#84949b" />

      <g className="hot" style={{ clipPath: `inset(0 ${share * 100}% 0 0)` }}>
        <path d="M850 262q0-6 6-6h209v34H856q-6 0-6-6z" fill="#f0562b" />
        <path d="M856 256h209v11H850v-5q0-6 6-6z" fill="#ffb020" />
      </g>
      <g className="blade" style={{ clipPath: `inset(0 0 0 ${100 - share * 100}%)` }}>
        <path d="M850 274l40-14h175v28H890z" fill="#ccd6d9" />
        <path d="M850 274h215v14H890z" fill="#84949b" />
      </g>
      <path d="M1063 248h11v52h-11z" fill="#ffb020" />
      <path d="M1074 265h46v18h-46z" fill="#a9602f" />
      <circle cx="1126" cy="274" r="10" fill="#ffb020" />

      <g key={strikes} className={strikes ? 'strike' : undefined}>
        <g className="hammer" style={{ transformOrigin: `${edge + 190}px 212px` }}>
          <path d={`M${edge + 8} 206h170v13H${edge + 8}z`} fill="#a9602f" />
          <path d={`M${edge - 22} 180h44v74h-44z`} fill="#23161a" />
        </g>
        <g stroke="#ffe08a" strokeWidth="7" strokeLinecap="round">
          {SPARKS.map(([x, y]) => (
            <path
              key={x}
              className="spark"
              style={{ '--x': `${x}px`, '--y': `${y}px` } as React.CSSProperties}
              d={`M${edge + x / 4} ${254 + y / 4}l${x / 6} ${y / 6}`}
            />
          ))}
        </g>
      </g>

      <rect y="378" width="1760" height="42" fill="#23161a" />
    </svg>
  )
}
