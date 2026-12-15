import { useState } from 'react'
import { Link } from 'react-router-dom'
import { PROJECT_LABEL, SKIP_RIVOLUZIONE, controfferta, phaseBudget, riparazioneAt, summarize, topPaid } from '../engine/market'
import { MIN_PORTIERI, ROLES, ROSA_SIZE, type Role, type Slot } from '../engine/rules'
import { useStore } from '../store/store'
import type { MarketPhase, MoveKind, Project } from '../store/types'
import { Button, Card, Chip, Empty, Field, H, Modal, Notice, Segmented, inputCls } from '../components/ui'
import { cx } from '../lib'

interface Step {
  key: string
  title: string
  text: string
}

function stepsFor(presidents: number, project: Project, riparazione: string): Step[] {
  const solo = presidents === 1
  const common1: Step[] = [
    {
      key: 'team',
      title: solo ? 'Scegli la squadra e l’allenatore' : 'Compra la squadra e l’allenatore (busta chiusa)',
      text: solo
        ? 'In single player non li compri: li scegli liberamente tra le 20 squadre e i 10 allenatori. Le altre squadre restano BOT.'
        : 'Ognuno scrive di nascosto la cifra che offre per la squadra e per l’allenatore (parte dai 650 milioni). Poi si scoprono le buste: l’offerta più alta vince. Chi perde rifà un’offerta per quello che è rimasto. I milioni avanzati NON si possono usare per l’asta calciatori.',
    },
  ]
  const progetto: Step[] = solo
    ? [{ key: 'progetto', title: 'Niente sviluppo societario', text: 'In single player non si applica lo sviluppo (Continuità/Rivoluzione), ma puoi usare i potenziamenti.' }]
    : [
        {
          key: 'progetto',
          title: 'Scegli il progetto: Continuità o Rivoluzione',
          text: 'Continuità costa 100 milioni dei 650: i 2° slot diventano subito 1° slot e hai 650 all’asta, 80 alla riparazione. Rivoluzione costa 0: hai 750 all’asta, 100 alla riparazione e 4 skip al Draft, ma i 2° slot si promuovono solo se giocano in un ruolo valorizzato dal mister o con la sua stessa abilità.',
        },
      ]
  const potenz: Step[] = [
    { key: 'potenz', title: 'Scegli fino a 2 potenziamenti', text: 'Dai: Centro medico, Rapporti con i media, Stadio, Influenza sulla classe arbitrale, Tour globale, Legami con i procuratori. Valgono anche in single player.' },
  ]
  const asta: Step[] = [
    { key: 'mazzo', title: 'Prepara il mazzo dell’asta', text: 'Nel manuale (p. 14) la tabella dice quante carte di ogni ruolo e slot mettere in base al numero di Presidenti. Il resto resta nella scatola. Puoi scegliere liberamente quali calciatori, guardando abilità, infortuni e clausole.' },
    { key: 'modalita', title: 'Accordatevi su come fare l’asta', text: 'Si sceglie: divisione per ruolo o per slot, chiamata libera a turno oppure casuale. E si decide se i rilanci sono a voce o a busta chiusa.' },
    { key: 'asta', title: 'Fate l’asta calciatori', text: `Budget ${phaseBudget(project, 'asta', presidents)} milioni. Tutti i prezzi partono da 1. Il prezzo di ogni calciatore va segnato nella scheda “Movimenti” qui sotto. La rosa finale è di 18 calciatori con almeno 2 portieri. Se finisci i crediti prima di completare la rosa devi svincolare uno dei tuoi 3 calciatori più pagati: potrà essere comprato dagli altri alla riparazione.` },
    { key: 'scambi', title: 'Scambi finali tra Presidenti', text: 'A fine asta potete accordarvi per scambi tra voi. Per velocizzare si possono distribuire a caso 5 calciatori di 3° slot.' },
  ]
  const draft: Step[] = [
    { key: 'mazzo', title: 'Prepara il mazzo del Draft', text: 'Nel manuale (pp. 15-16) la tabella “Asta Draft” dice quante carte di ogni ruolo e slot mettere per il numero di Presidenti (anche 1). Mescola spargendo le carte sul tavolo, poi ricomponi il mazzo.' },
    { key: 'draft', title: 'Pesca e scegli', text: `A turno peschi 3 carte coperte e scegli subito 1 calciatore da tenere, senza rilanci. ${project === 'rivoluzione' ? `Con Rivoluzione hai ${SKIP_RIVOLUZIONE} skip: puoi scartare i tre pescati e pescarne altri 3.` : ''} Si va avanti finché tutti hanno 18 calciatori. Se serve, rimescola gli scarti. Segna ogni scelta in “Movimenti”.` },
    {
      key: 'miniasta',
      title: 'Mini asta finale (fino a 2 svincoli)',
      text: solo
        ? 'A fine Draft puoi svincolare fino a 2 calciatori e comprarne di nuovi con 100 milioni. Scrivi a busta chiusa la tua offerta per ognuno e una seconda offerta; poi tiri due volte il dado per simulare la controfferta del gioco (vedi “Strumenti”). Se la tua offerta è più alta il calciatore è tuo, altrimenti chiami un altro.'
        : 'A fine Draft ognuno può svincolare fino a 2 calciatori e comprarne altri con la mini asta: budget 80 milioni (100 con Rivoluzione). Offerte a busta chiusa aperte tutte insieme; chi non prende nessuno rifà offerta sui rimasti.',
    },
  ]
  const fine: Step[] = [
    { key: 'formazione', title: 'Imposta modulo e formazione', text: 'Vai in Rosa → Formazione: scegli il modulo e metti i giocatori. Chi gioca fuori ruolo conta come 3° slot.' },
    { key: 'via', title: 'Inizia il campionato', text: `L’asta di riparazione si fa ${riparazione}. Prima di quel momento il mercato è chiuso.` },
  ]
  return [...common1, ...progetto, ...potenz, ...(solo ? draft : asta), ...fine]
}

const PHASE_LABEL: Record<MarketPhase, string> = { asta: 'Asta iniziale', draft: 'Draft', riparazione: 'Riparazione' }
const KIND_LABEL: Record<MoveKind, string> = { acquisto: 'Acquisto', svincolo: 'Svincolo', scambio: 'Scambio', clausola: 'Clausola' }

export default function Mercato() {
  const { market, roster, season, setMarket, toggleStep } = useStore()
  const solo = market.presidents === 1
  const project: Project = solo ? 'nessuno' : market.project === 'nessuno' ? 'continuita' : market.project
  const [open, setOpen] = useState<string | null>(null)
  const steps = stepsFor(market.presidents, project, season ? riparazioneAt(season.mode) : 'a metà campionato')
  const done = steps.filter((s) => market.steps[s.key]).length
  const phases: MarketPhase[] = solo ? ['draft', 'riparazione'] : ['asta', 'draft', 'riparazione']
  const [phase, setPhase] = useState<MarketPhase>(solo ? 'draft' : 'asta')
  const activePhase = phases.includes(phase) ? phase : phases[0]

  return (
    <div className="mx-auto grid w-full max-w-3xl gap-4">
      <Card>
        <H>1 · Come giocate</H>
        <div className="grid gap-3">
          <Field label="Presidenti al tavolo" hint={solo ? 'Da solo si usa l’Asta Draft: peschi 3 carte e ne scegli 1.' : 'In più di uno si fa l’asta con le buste. Il Draft si può usare lo stesso.'}>
            <Segmented
              value={market.presidents}
              onChange={(n) => setMarket({ presidents: n, project: n === 1 ? 'nessuno' : market.project === 'nessuno' ? 'continuita' : market.project })}
              options={[1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ value: n, label: n }))}
              className="w-full"
            />
          </Field>
          {!solo && (
            <Field label="Il tuo progetto">
              <Segmented
                value={project}
                onChange={(p) => setMarket({ project: p })}
                options={[
                  { value: 'continuita' as Project, label: 'Continuità (−100M)' },
                  { value: 'rivoluzione' as Project, label: 'Rivoluzione' },
                ]}
                className="w-full"
              />
            </Field>
          )}
          <div className="flex flex-wrap gap-2 text-sm">
            <Chip tone="club">{PROJECT_LABEL[project]}</Chip>
            {!solo && <Chip>Asta {phaseBudget(project, 'asta', market.presidents)}M</Chip>}
            <Chip>Draft / mini asta {phaseBudget(project, 'draft', market.presidents)}M</Chip>
            <Chip>Riparazione {phaseBudget(project, 'riparazione', market.presidents)}M</Chip>
            {project === 'rivoluzione' && <Chip tone="gold">{SKIP_RIVOLUZIONE} skip al Draft</Chip>}
          </div>
          {!solo && <Notice>L’app tiene la rosa di un solo Presidente: i calciatori degli altri li segni sul loro taccuino.</Notice>}
        </div>
      </Card>

      <Card>
        <H right={<Chip tone={done === steps.length ? 'good' : 'gold'}>{done}/{steps.length}</Chip>}>2 · Il percorso passo passo</H>
        <ol className="grid gap-2">
          {steps.map((s, i) => {
            const isOpen = open === s.key
            return (
              <li key={s.key} className={cx('rounded-xl border p-3', market.steps[s.key] ? 'border-good/30 bg-good/5' : 'border-line bg-bg/40')}>
                <div className="flex items-start gap-3">
                  <button aria-label="Fatto" onClick={() => toggleStep(s.key)} className={cx('mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg border text-sm font-bold', market.steps[s.key] ? 'border-good bg-good/20 text-good' : 'border-line text-mute')}>
                    {market.steps[s.key] ? '✓' : i + 1}
                  </button>
                  <button className="min-w-0 flex-1 text-left" onClick={() => setOpen(isOpen ? null : s.key)}>
                    <div className="font-semibold">{s.title}</div>
                    {isOpen && <p className="mt-1 text-sm leading-relaxed text-mute">{s.text}</p>}
                    {!isOpen && <div className="text-xs text-mute">Tocca per leggere</div>}
                  </button>
                </div>
              </li>
            )
          })}
        </ol>
        <p className="mt-3 text-xs text-mute">I numeri sono quelli del regolamento (pp. 9-10, 14-16, 19). Le tabelle con le quantità di carte da mettere nel mazzo restano sul manuale.</p>
      </Card>

      <Card>
        <H>3 · Movimenti e budget</H>
        <Segmented value={activePhase} onChange={setPhase} options={phases.map((p) => ({ value: p, label: PHASE_LABEL[p] }))} className="mb-3 w-full" />
        <Movimenti phase={activePhase} project={project} presidents={market.presidents} />
      </Card>

      <Strumenti project={project} solo={solo} />

      {roster.length === 0 && (
        <Empty title="Rosa ancora vuota" action={<Link to="/rosa" className="text-club underline">Vai in Rosa</Link>}>
          Con il pulsante “＋ Acquisto” qui sopra i calciatori finiscono anche in rosa.
        </Empty>
      )}
    </div>
  )
}

function Movimenti({ phase, project, presidents }: { phase: MarketPhase; project: Project; presidents: number }) {
  const { market, roster, addMove, removeMove, removePlayer } = useStore()
  const budget = phaseBudget(project, phase, presidents)
  const sum = summarize(market.moves, phase, budget)
  const moves = market.moves.filter((m) => m.phase === phase)
  const [buy, setBuy] = useState(false)
  const [sell, setSell] = useState(false)
  const portieri = roster.filter((p) => p.role === 'P').length
  const top = phase === 'asta' ? topPaid(market.moves) : []
  const over = sum.rimasto < 0
  const svinOver = sum.svincoliMax !== null && sum.svincoli > sum.svincoliMax

  return (
    <div className="grid gap-3">
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl bg-panel2/70 p-2">
          <div className="text-[11px] uppercase tracking-wider text-mute">Budget</div>
          <div className="display num text-2xl font-extrabold">{budget}</div>
        </div>
        <div className="rounded-xl bg-panel2/70 p-2">
          <div className="text-[11px] uppercase tracking-wider text-mute">Speso</div>
          <div className="display num text-2xl font-extrabold">{sum.speso}</div>
        </div>
        <div className={cx('rounded-xl p-2', over ? 'bg-bad/15' : 'bg-panel2/70')}>
          <div className="text-[11px] uppercase tracking-wider text-mute">Rimasto</div>
          <div className={cx('display num text-2xl font-extrabold', over ? 'text-bad' : 'text-good')}>{sum.rimasto}</div>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Chip tone={roster.length === ROSA_SIZE ? 'good' : 'gold'}>Rosa {roster.length}/{ROSA_SIZE}</Chip>
        <Chip tone={portieri >= MIN_PORTIERI ? 'good' : 'bad'}>Portieri {portieri}/{MIN_PORTIERI}</Chip>
        {sum.svincoliMax !== null && (
          <Chip tone={svinOver ? 'bad' : 'neutral'}>
            Svincoli {sum.svincoli}/{sum.svincoliMax}
          </Chip>
        )}
      </div>
      {over && <Notice tone="bad">Hai speso più del budget di {-sum.rimasto} milioni.</Notice>}
      {phase === 'asta' && sum.rimasto <= 0 && roster.length < ROSA_SIZE && (
        <Notice tone="warn">Crediti finiti con la rosa incompleta: devi svincolare uno dei 3 più pagati{top.length ? ` (${top.map((t) => `${t.name} ${t.price}M`).join(', ')})` : ''}. Potrà essere preso da un altro Presidente alla riparazione.</Notice>
      )}
      {phase === 'riparazione' && (
        <Notice>Alla riparazione non puoi aggiungere liberamente nuovi 1° o 2° slot: per comprarne uno devi svincolarne uno dello stesso slot che non rende o non è compatibile col mister. Svincolare fino a 5 senza incassare milioni.</Notice>
      )}
      <div className="flex gap-2">
        <Button variant="primary" onClick={() => setBuy(true)} className="flex-1">＋ Acquisto</Button>
        <Button onClick={() => setSell(true)} className="flex-1">− Svincolo</Button>
      </div>
      {moves.length === 0 ? (
        <p className="text-center text-sm text-mute">Nessun movimento in questa fase.</p>
      ) : (
        <ul className="grid gap-1.5">
          {moves.map((m) => (
            <li key={m.id} className="flex items-center gap-2 rounded-xl border border-line bg-bg/40 px-3 py-2">
              <Chip tone={m.kind === 'svincolo' ? 'bad' : 'good'}>{KIND_LABEL[m.kind]}</Chip>
              <div className="min-w-0 flex-1">
                <div className="truncate font-semibold">{m.name}</div>
                <div className="text-xs text-mute">
                  {m.role ?? ''} {m.slot ? `${m.slot}S${m.prime ? '★' : ''}` : ''} {m.note}
                </div>
              </div>
              <div className="display num font-bold">{m.kind === 'svincolo' ? '—' : `${m.price}M`}</div>
              <button aria-label="Elimina movimento" onClick={() => removeMove(m.id)} className="grid size-8 place-items-center rounded-lg text-mute hover:bg-panel2 hover:text-bad">✕</button>
            </li>
          ))}
        </ul>
      )}
      <BuyModal open={buy} onClose={() => setBuy(false)} phase={phase} onSave={(v) => { addMove({ phase, kind: v.kind, name: v.name, role: v.role, slot: v.slot, prime: v.prime, price: v.price, note: v.note }, v.toRoster ? { name: v.name, role: v.role, slot: v.slot, prime: v.prime, fragile: v.fragile, icona: v.icona, clause: v.clause } : undefined); setBuy(false) }} />
      <Modal open={sell} onClose={() => setSell(false)} title="Chi svincoli?">
        <div className="grid gap-1.5">
          {roster.length === 0 && <p className="text-sm text-mute">Rosa vuota.</p>}
          {roster.map((p) => (
            <button
              key={p.id}
              onClick={() => {
                addMove({ phase, kind: 'svincolo', name: p.name, role: p.role, slot: p.slot, prime: p.prime, price: 0, playerId: p.id })
                removePlayer(p.id)
                setSell(false)
              }}
              className="flex min-h-12 items-center gap-3 rounded-xl border border-line bg-panel2 px-3 text-left hover:border-bad/60"
            >
              <Chip>{p.role}</Chip>
              <span className="flex-1 font-semibold">{p.name}</span>
              <span className="text-xs text-mute">{p.slot}S{p.prime ? '★' : ''}</span>
            </button>
          ))}
        </div>
      </Modal>
    </div>
  )
}

function BuyModal({ open, onClose, phase, onSave }: { open: boolean; onClose: () => void; phase: MarketPhase; onSave: (v: { kind: MoveKind; name: string; role: Role; slot: Slot; prime: boolean; price: number; note?: string; toRoster: boolean; clause?: number; fragile: boolean; icona: boolean }) => void }) {
  const [name, setName] = useState('')
  const [role, setRole] = useState<Role>('CC')
  const [slot, setSlot] = useState<Slot | null>(null)
  const [fragile, setFragile] = useState(false)
  const [icona, setIcona] = useState(false)
  const [prime, setPrime] = useState(false)
  const [price, setPrice] = useState('')
  const [kind, setKind] = useState<MoveKind>('acquisto')
  const [toRoster, setToRoster] = useState(true)
  const [clause, setClause] = useState('')
  const p = price === '' ? NaN : Number(price)
  // [DA CONFERMARE] Al Draft la scelta della carta non ha un prezzo scritto nel manuale: il prezzo è libero (anche 0).
  const minPrice = phase === 'asta' ? 1 : 0
  const valid = slot !== null && name.trim().length > 0 && Number.isFinite(p) && p >= minPrice
  return (
    <Modal open={open} onClose={onClose} title="Nuovo acquisto">
      <div className="grid gap-3">
        <Field label="Nome">
          <input autoFocus className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="Come scritto sulla carta" />
        </Field>
        <Field label="Ruolo">
          <div className="flex flex-wrap gap-1.5">
            {ROLES.map((r) => (
              <button key={r.code} onClick={() => setRole(r.code)} className={cx('min-h-10 rounded-lg border px-3 text-sm font-bold', role === r.code ? 'border-club bg-club/20' : 'border-line bg-panel2')}>
                {r.code}
              </button>
            ))}
          </div>
        </Field>
        <div className="flex items-end gap-3">
          <Field label="Slot">
            <Segmented value={slot as Slot} onChange={(s) => { setSlot(s); if (s === 2) setPrime(false) }} options={[1, 2, 3].map((s) => ({ value: s as Slot, label: `${s}°` }))} />
          </Field>
          <label className={cx('flex min-h-11 items-center gap-2 text-sm', slot === 2 && 'opacity-40')}>
            <input type="checkbox" disabled={slot === 2} checked={prime} onChange={(e) => setPrime(e.target.checked)} className="size-5 accent-[var(--color-club)]" />
            PRIME ★
          </label>
        </div>
        {slot === null && <p className="-mt-1 text-xs text-mute">Scegli lo slot: è la cifra bianca nel riquadro rosso della carta.</p>}
        <div className="flex flex-wrap gap-x-5">
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input type="checkbox" checked={fragile} onChange={(e) => setFragile(e.target.checked)} className="size-5 accent-[var(--color-club)]" />
            🩹 Fragilità fisica
          </label>
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input type="checkbox" checked={icona} onChange={(e) => setIcona(e.target.checked)} className="size-5 accent-[var(--color-club)]" />
            Icona
          </label>
        </div>
        <Field label="Tipo">
          <Segmented value={kind} onChange={setKind} options={[{ value: 'acquisto' as MoveKind, label: 'Acquisto' }, { value: 'clausola' as MoveKind, label: 'Clausola' }, { value: 'scambio' as MoveKind, label: 'Scambio' }]} className="w-full" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Prezzo (milioni)" hint={phase === 'asta' ? 'Da 1 in su' : undefined}>
            <input inputMode="numeric" className={inputCls} value={price} onChange={(e) => setPrice(e.target.value.replace(/\D/g, ''))} />
          </Field>
          <Field label="Clausola ($)" hint="Se la card ha il simbolo">
            <input inputMode="numeric" className={inputCls} value={clause} onChange={(e) => setClause(e.target.value.replace(/\D/g, ''))} />
          </Field>
        </div>
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" checked={toRoster} onChange={(e) => setToRoster(e.target.checked)} className="size-5 accent-[var(--color-club)]" />
          Aggiungi anche alla rosa
        </label>
        <Button
          variant="primary"
          disabled={!valid}
          onClick={() => {
            onSave({ kind, name: name.trim(), role, slot: slot as Slot, prime, price: p, toRoster, clause: clause ? Number(clause) : undefined, fragile, icona })
            setName('')
            setPrice('')
            setClause('')
            setPrime(false)
            setSlot(null)
            setFragile(false)
            setIcona(false)
            setKind('acquisto')
          }}
        >
          Salva acquisto
        </Button>
      </div>
    </Modal>
  )
}

function Strumenti({ project, solo }: { project: Project; solo: boolean }) {
  const { market, setMarket } = useStore()
  const [a, setA] = useState<number | null>(null)
  const [b, setB] = useState<number | null>(null)
  const c = a ? controfferta(a, b) : null
  return (
    <Card>
      <H>4 · Strumenti</H>
      <div className="grid gap-4">
        {project === 'rivoluzione' && (
          <div className="flex items-center justify-between gap-3 rounded-xl bg-panel2/70 p-3">
            <div>
              <div className="font-semibold">Skip del Draft</div>
              <div className="text-xs text-mute">Scarti i 3 calciatori pescati e ne peschi altri 3.</div>
            </div>
            <div className="flex items-center gap-2">
              <button aria-label="meno" onClick={() => setMarket({ skipsUsed: Math.max(0, market.skipsUsed - 1) })} className="size-10 rounded-lg border border-line bg-bg/60 text-xl font-bold">−</button>
              <span className="display num w-14 text-center text-xl font-extrabold">{market.skipsUsed}/{SKIP_RIVOLUZIONE}</span>
              <button aria-label="più" onClick={() => setMarket({ skipsUsed: Math.min(SKIP_RIVOLUZIONE, market.skipsUsed + 1) })} className="size-10 rounded-lg border border-line bg-bg/60 text-xl font-bold">＋</button>
            </div>
          </div>
        )}
        {solo ? (
          <div>
            <div className="font-semibold">Controfferta del gioco (single player)</div>
            <p className="mb-2 text-xs text-mute">Scrivi la tua offerta, poi tira il dado due volte: il primo è la decina, il secondo l’unità (7 poi 2 = 72 milioni). Se esce prima 10, 11 o 12 ti fermi lì.</p>
            <div className="mb-1 text-xs font-semibold uppercase text-mute">Primo lancio</div>
            <div className="mb-2 grid grid-cols-6 gap-1.5">
              {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
                <button key={n} onClick={() => { setA(n); setB(null) }} className={cx('min-h-10 rounded-lg border text-lg font-bold', a === n ? 'border-club bg-club/20' : 'border-line bg-panel2')}>{n}</button>
              ))}
            </div>
            {a !== null && a < 10 && (
              <>
                <div className="mb-1 text-xs font-semibold uppercase text-mute">Secondo lancio</div>
                <div className="grid grid-cols-6 gap-1.5">
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
                    <button key={n} onClick={() => setB(n)} className={cx('min-h-10 rounded-lg border text-lg font-bold', b === n ? 'border-club bg-club/20' : 'border-line bg-panel2')}>{n}</button>
                  ))}
                </div>
              </>
            )}
            {c && (
              <div className="mt-3 rounded-xl bg-panel2/70 p-3 text-center">
                {c.value !== null && <div className="display num text-4xl font-extrabold text-gold">{c.value}M</div>}
                <div className="text-sm text-mute">{c.nota}</div>
                {c.value !== null && <div className="mt-1 text-sm">Se la tua offerta è più alta, il calciatore è tuo. Altrimenti ne chiami un altro.</div>}
              </div>
            )}
          </div>
        ) : (
          <p className="text-sm text-mute">Con più Presidenti i rilanci li fate voi al tavolo: qui segni solo il prezzo finale.</p>
        )}
      </div>
    </Card>
  )
}
