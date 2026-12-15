import { Crest } from './Crest'
import { Field, Segmented, inputCls } from './ui'
import type { Club, CrestPattern } from '../store/types'

const SWATCHES = ['#d6262c', '#1f45a8', '#1f9d55', '#f0c419', '#161616', '#f1f1ee', '#6b2f9a', '#7d1531', '#2f8fe0', '#f08a1c']

export function ClubForm({ value, onChange }: { value: Club; onChange: (c: Club) => void }) {
  const set = (p: Partial<Club>) => onChange({ ...value, ...p })
  return (
    <div className="grid gap-4 sm:grid-cols-[auto_1fr]">
      <div className="flex flex-col items-center gap-2">
        <Crest {...value} name={value.name || '?'} size={96} />
        <span className="text-xs text-mute">Anteprima stemma</span>
      </div>
      <div className="grid gap-3">
        <Field label="Nome del club">
          <input className={inputCls} value={value.name} maxLength={28} onChange={(e) => set({ name: e.target.value })} placeholder="Es. Pesaro Calcio 1898" />
        </Field>
        <Field label="Presidente">
          <input className={inputCls} value={value.president} maxLength={28} onChange={(e) => set({ president: e.target.value })} placeholder="Il tuo nome" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          {(['primary', 'secondary'] as const).map((k) => (
            <Field key={k} label={k === 'primary' ? 'Colore principale' : 'Colore secondario'}>
              <div className="flex items-center gap-2">
                <input type="color" value={value[k]} onChange={(e) => set({ [k]: e.target.value })} className="h-11 w-14 shrink-0 cursor-pointer rounded-lg border border-line bg-transparent" aria-label={k} />
                <div className="flex flex-wrap gap-1">
                  {SWATCHES.slice(0, 5).map((c) => (
                    <button key={c} type="button" aria-label={c} onClick={() => set({ [k]: c })} className="size-5 rounded-full ring-1 ring-white/20" style={{ background: c }} />
                  ))}
                </div>
              </div>
            </Field>
          ))}
        </div>
        <Field label="Disegno">
          <Segmented<CrestPattern>
            value={value.pattern}
            onChange={(pattern) => set({ pattern })}
            options={[
              { value: 'solid', label: 'Tinta unita' },
              { value: 'stripes', label: 'Righe' },
              { value: 'half', label: 'Metà' },
              { value: 'hoops', label: 'Fasce' },
            ]}
          />
        </Field>
      </div>
    </div>
  )
}

export const defaultClub = (): Club => ({ name: '', president: '', primary: '#1f45a8', secondary: '#f0c419', pattern: 'stripes' })
