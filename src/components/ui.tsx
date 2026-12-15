import { useEffect, type ReactNode } from 'react'
import { cx } from '../lib'

export function Card({ children, className, ...rest }: { children: ReactNode; className?: string } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div {...rest} className={cx('rounded-2xl border border-line bg-panel/90 p-4 shadow-[0_1px_0_rgba(255,255,255,.04)_inset]', className)}>
      {children}
    </div>
  )
}

export function H({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className="display text-sm font-bold tracking-widest text-mute">{children}</h2>
      {right}
    </div>
  )
}

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' | 'danger' | 'soft'; small?: boolean }
export function Button({ variant = 'soft', small, className, ...rest }: BtnProps) {
  return (
    <button
      {...rest}
      className={cx(
        'inline-flex select-none items-center justify-center gap-2 rounded-xl font-semibold transition active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-40',
        small ? 'min-h-9 px-3 text-sm' : 'min-h-11 px-4',
        variant === 'primary' && 'bg-club text-[#04140a] hover:brightness-110',
        variant === 'soft' && 'border border-line bg-panel2 text-ink hover:border-club/60',
        variant === 'ghost' && 'text-mute hover:text-ink',
        variant === 'danger' && 'border border-bad/50 bg-bad/10 text-bad hover:bg-bad/20',
        className,
      )}
    />
  )
}

export function Chip({ children, tone = 'neutral', className }: { children: ReactNode; tone?: 'neutral' | 'good' | 'bad' | 'gold' | 'club'; className?: string }) {
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-bold leading-tight',
        tone === 'neutral' && 'bg-panel2 text-mute ring-1 ring-line',
        tone === 'good' && 'bg-good/15 text-good ring-1 ring-good/30',
        tone === 'bad' && 'bg-bad/15 text-bad ring-1 ring-bad/30',
        tone === 'gold' && 'bg-gold/15 text-gold ring-1 ring-gold/30',
        tone === 'club' && 'bg-club/15 text-club ring-1 ring-club/30',
        className,
      )}
    >
      {children}
    </span>
  )
}

export function Segmented<T extends string | number>({
  value,
  onChange,
  options,
  className,
}: {
  value: T
  onChange: (v: T) => void
  options: { value: T; label: ReactNode; disabled?: boolean }[]
  className?: string
}) {
  return (
    <div className={cx('inline-flex rounded-xl border border-line bg-bg/60 p-1', className)}>
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          disabled={o.disabled}
          onClick={() => onChange(o.value)}
          className={cx(
            'min-h-9 flex-1 rounded-lg px-3 text-sm font-semibold transition disabled:opacity-30',
            o.value === value ? 'bg-club text-[#04140a]' : 'text-mute hover:text-ink',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-mute">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-mute">{hint}</span>}
    </label>
  )
}

export const inputCls =
  'min-h-11 w-full rounded-xl border border-line bg-bg/70 px-3 text-ink outline-none placeholder:text-mute/60 focus:border-club focus:ring-1 focus:ring-club'

export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', k)
      document.body.style.overflow = ''
    }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-label={title} className="safe-b max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-line bg-panel p-5 shadow-2xl sm:rounded-3xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="display text-lg font-bold">{title}</h3>
          <button onClick={onClose} aria-label="Chiudi" className="grid size-9 place-items-center rounded-full text-mute hover:bg-panel2 hover:text-ink">
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <Card className="py-10 text-center">
      <p className="display text-lg font-bold">{title}</p>
      {children && <p className="mx-auto mt-2 max-w-md text-sm text-mute">{children}</p>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </Card>
  )
}

export function Notice({ tone = 'info', children }: { tone?: 'info' | 'warn' | 'bad' | 'good'; children: ReactNode }) {
  return (
    <div
      className={cx(
        'rounded-xl border px-3 py-2 text-sm',
        tone === 'info' && 'border-line bg-panel2/60 text-mute',
        tone === 'warn' && 'border-gold/40 bg-gold/10 text-gold',
        tone === 'bad' && 'border-bad/40 bg-bad/10 text-bad',
        tone === 'good' && 'border-good/40 bg-good/10 text-good',
      )}
    >
      {children}
    </div>
  )
}
