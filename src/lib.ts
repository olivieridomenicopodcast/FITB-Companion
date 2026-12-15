export const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(' ')

/** Luminanza relativa 0..1 di un colore #rrggbb */
export function luminance(hex: string): number {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex)
  if (!m) return 0
  const n = parseInt(m[1], 16)
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2]
}

export const readableOn = (bg: string) => (luminance(bg) > 0.4 ? '#0b1a12' : '#ffffff')

/** Colore d'accento dell'interfaccia: il più chiaro tra i colori del club, se leggibile su fondo scuro. */
export function accentFor(primary: string, secondary: string): string {
  const cands = [primary, secondary].filter((c) => luminance(c) >= 0.18)
  if (!cands.length) return '#2fd37a'
  return cands.sort((a, b) => luminance(b) - luminance(a))[0]
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[1][0]).toUpperCase()
}

export function surname(name: string): string {
  const p = name.trim().split(/\s+/)
  return p.length > 1 ? p.slice(1).join(' ') : p[0]
}

export const fmtDate = (t: number) =>
  new Date(t).toLocaleString('it-IT', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
