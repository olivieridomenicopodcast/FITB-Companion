import { useId } from 'react'
import type { CrestPattern } from '../store/types'
import { initials, readableOn } from '../lib'

interface Props {
  primary: string
  secondary: string
  pattern: CrestPattern
  name: string
  size?: number
}

const SHIELD = 'M50 4 L92 15 V50 C92 75 73 92 50 98 C27 92 8 75 8 50 V15 Z'

export function Crest({ primary, secondary, pattern, name, size = 44 }: Props) {
  const id = useId().replace(/:/g, '')
  const text = readableOn(pattern === 'solid' ? primary : primary)
  return (
    <svg width={size} height={size} viewBox="0 0 100 104" role="img" aria-label={`Stemma ${name}`} className="shrink-0">
      <defs>
        <clipPath id={`c${id}`}>
          <path d={SHIELD} />
        </clipPath>
      </defs>
      <g clipPath={`url(#c${id})`}>
        <rect x="0" y="0" width="100" height="104" fill={primary} />
        {pattern === 'stripes' &&
          [0, 1, 2, 3].map((i) => <rect key={i} x={8 + i * 21} y="0" width="10.5" height="104" fill={secondary} />)}
        {pattern === 'half' && <rect x="50" y="0" width="50" height="104" fill={secondary} />}
        {pattern === 'hoops' &&
          [0, 1, 2].map((i) => <rect key={i} x="0" y={14 + i * 28} width="100" height="14" fill={secondary} />)}
      </g>
      <path d={SHIELD} fill="none" stroke="rgba(255,255,255,.55)" strokeWidth="3" />
      <text
        x="50"
        y="60"
        textAnchor="middle"
        fontFamily="Arial Black, Arial, sans-serif"
        fontWeight="900"
        fontSize="30"
        fill={text}
        stroke={pattern === 'solid' ? 'none' : 'rgba(0,0,0,.35)'}
        strokeWidth={pattern === 'solid' ? 0 : 1.2}
        paintOrder="stroke"
      >
        {initials(name)}
      </text>
    </svg>
  )
}

// ---- Stemmi per le squadre BOT: colori ricavati dal nome (es. "RossoBlu") ----
const COLOR_WORDS: [RegExp, string][] = [
  [/^ner/i, '#161616'],
  [/^azzurr/i, '#2f8fe0'],
  [/^rosso|^rossa/i, '#d6262c'],
  [/^bianc/i, '#f1f1ee'],
  [/^giall/i, '#f0c419'],
  [/^blu/i, '#1f45a8'],
  [/^viola/i, '#6b2f9a'],
  [/^granata/i, '#7d1531'],
  [/^verde/i, '#1f9d55'],
  [/^celeste/i, '#86c8f0'],
  [/^arancio/i, '#f08a1c'],
]

export function botColors(teamName: string): { primary: string; secondary: string; pattern: CrestPattern } {
  const words = (teamName.split(' ')[1] ?? '').match(/[A-Z][a-z]+/g) ?? []
  const cols = words.map((w) => COLOR_WORDS.find(([re]) => re.test(w))?.[1]).filter(Boolean) as string[]
  const primary = cols[0] ?? '#3b4f44'
  const secondary = cols[1] ?? cols[0] ?? '#5d7568'
  const hash = [...teamName].reduce((a, c) => a + c.charCodeAt(0), 0)
  const pattern: CrestPattern = cols.length < 2 ? 'solid' : (['stripes', 'half', 'hoops'] as const)[hash % 3]
  return { primary, secondary, pattern }
}

export function TeamCrest({ name, size = 36, club }: { name: string; size?: number; club?: { primary: string; secondary: string; pattern: CrestPattern } | null }) {
  const c = club ?? botColors(name)
  return <Crest {...c} name={name.split(' ')[0]} size={size} />
}
