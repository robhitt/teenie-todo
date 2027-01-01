import { cn } from '@/lib/utils'

/** Points for a star whose spikes alternate between long and short */
function starPoints(spikes: number, long: number, short: number, inner: number, center = 50) {
  return Array.from({ length: spikes * 2 }, (_, i) => {
    const radius = i % 2 ? inner : i % 4 === 0 ? long : short
    const angle = (Math.PI * i) / spikes - Math.PI / 2
    return `${(center + radius * Math.cos(angle)).toFixed(2)},${(center + radius * Math.sin(angle)).toFixed(2)}`
  }).join(' ')
}

const ATOMIC_STAR = starPoints(8, 50, 27, 6)
const CHECK_STAR = starPoints(12, 50, 42, 31)

/** Thin-spiked atomic star, for decoration */
export function Starburst({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={cn('shrink-0', className)}>
      <polygon points={ATOMIC_STAR} fill="currentColor" />
    </svg>
  )
}

/** The checked state of a checkbox */
export function CheckBurst({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={cn('shrink-0 text-tomato', className)}>
      <polygon points={CHECK_STAR} fill="currentColor" />
      <path d="M33 52l12 12 23-27" fill="none" stroke="#fff" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

const RAYS = 12

/** Sunburst wall clock whose rays light up as items get done */
export function ProgressClock({ done, total, className }: { done: number; total: number; className?: string }) {
  const left = total - done
  // Only a finished list lights every ray, and any progress lights at least one
  const lit = left === 0 ? RAYS : done === 0 ? 0 : Math.min(RAYS - 1, Math.max(1, Math.round((done / total) * RAYS)))

  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={cn('shrink-0', className)}>
      {Array.from({ length: RAYS }, (_, i) => {
        const tip = i % 2 ? 11 : 6
        const color = i < lit ? 'var(--color-tomato)' : 'var(--color-ray)'
        return (
          <g key={i} transform={`rotate(${i * 30} 50 50)`} className="transition-colors duration-300">
            <line x1="50" y1="28" x2="50" y2={tip} stroke={color} strokeWidth="2.5" />
            <circle cx="50" cy={tip} r="4.5" fill={color} />
          </g>
        )
      })}
      <circle cx="50" cy="50" r="23" fill="var(--color-foreground)" />
      <text x="50" y="51" textAnchor="middle" dominantBaseline="central" fontSize={left > 99 ? 18 : 25} fill="#fff" className="font-display">
        {left}
      </text>
    </svg>
  )
}

function SignTile({ x, y, tilt, fill, children }: { x: number; y: number; tilt: number; fill: string; children: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt})`}>
      <path d="M-38-42Q0-52 40-44 50 0 42 42 0 52-40 44-50 0-38-42Z" fill={fill} stroke="var(--color-foreground)" strokeWidth="5" />
      <text textAnchor="middle" y={children === 'o' ? 17 : 23} fontSize="66" fill="var(--color-foreground)" className="font-logo">{children}</text>
    </g>
  )
}

/** Googie roadside sign for the sign-in page */
export function RoadsideSign({ className }: { className?: string }) {
  const bulbs = [[92, 176], [150, 168], [208, 160], [266, 152], [324, 144], [382, 136]]
  return (
    <svg viewBox="0 0 500 600" preserveAspectRatio="xMidYMax meet" aria-hidden="true" className={className}>
      {/* poles */}
      <path d="M176 130h16l10 470h-30zM292 90h16l14 510h-30z" fill="var(--color-foreground)" />
      <path d="M180 470h132v12H180zM180 520h134v12H180z" fill="var(--color-foreground)" />
      {/* boomerang */}
      <path d="M20 300C36 130 190 52 470 76c26 3 24 34 0 38C280 128 150 190 92 338 76 378 14 356 20 300Z" fill="var(--color-mustard)" stroke="var(--color-foreground)" strokeWidth="5" />
      {/* main panel */}
      <path d="M50 184Q48 162 70 159L434 107Q458 104 456 128L440 264Q438 282 418 284L84 308Q64 309 62 290Z" fill="var(--color-tomato)" stroke="var(--color-foreground)" strokeWidth="5" />
      {bulbs.map(([x, y], i) => (
        <circle key={x} cx={x} cy={y} r="6" fill={i % 2 ? 'var(--color-mustard)' : '#fff'} className="sign-bulb" style={{ animationDelay: `${(i % 2) * 0.8}s` }} />
      ))}
      <text x="252" y="256" textAnchor="middle" fontSize="92" fill="#fff" transform="rotate(-6 252 226)" className="font-logo">Teenie</text>
      {/* hanging letters */}
      <SignTile x={100} y={370} tilt={-7} fill="#fff">T</SignTile>
      <SignTile x={200} y={378} tilt={5} fill="var(--color-mustard)">o</SignTile>
      <SignTile x={302} y={368} tilt={-4} fill="#fff">D</SignTile>
      <SignTile x={402} y={376} tilt={7} fill="var(--color-mustard)">o</SignTile>
      {/* star on top */}
      <polygon points={ATOMIC_STAR} fill="#fff" transform="translate(226 0) scale(1.5)" />
    </svg>
  )
}
