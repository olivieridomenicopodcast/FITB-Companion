import { useEffect } from 'react'
import { NavLink, Navigate, Route, Routes } from 'react-router-dom'
import { useStore } from './store/store'
import { accentFor, cx } from './lib'
import { Crest } from './components/Crest'
import { BuildBadge } from './components/BuildBadge'
import Dashboard from './pages/Dashboard'
import Rosa from './pages/Rosa'
import Campionato from './pages/Campionato'
import MatchDay from './pages/MatchDay'
import Mercato from './pages/Mercato'
import Impostazioni from './pages/Impostazioni'
import Setup from './pages/Setup'

const NAV = [
  { to: '/', label: 'Dashboard', icon: '🏟️', end: true },
  { to: '/rosa', label: 'Rosa', icon: '👕' },
  { to: '/mercato', label: 'Mercato', icon: '💰' },
  { to: '/match', label: 'Match Day', icon: '🎲' },
  { to: '/campionato', label: 'Campionato', icon: '🏆' },
  { to: '/impostazioni', label: 'Impostazioni', icon: '⚙️' },
]

export default function App() {
  const club = useStore((s) => s.club)

  // I colori del club diventano l'accento dell'interfaccia
  useEffect(() => {
    const accent = club ? accentFor(club.primary, club.secondary) : '#2fd37a'
    document.documentElement.style.setProperty('--color-club', accent)
  }, [club])

  if (!club) {
    return (
      <>
        <Setup />
        <BuildBadge className="fixed bottom-2 left-2 z-40" />
      </>
    )
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-[1400px]">
      {/* Barra laterale (desktop) */}
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col justify-between border-r border-line bg-panel/60 p-4 md:flex">
        <div>
          <div className="mb-6 flex items-center gap-3">
            <Crest {...club} size={48} />
            <div className="min-w-0">
              <div className="display truncate text-lg font-bold leading-tight">{club.name}</div>
              <div className="truncate text-xs text-mute">Pres. {club.president || '—'}</div>
            </div>
          </div>
          <nav className="flex flex-col gap-1">
            {NAV.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.end}
                className={({ isActive }) =>
                  cx('flex min-h-11 items-center gap-3 rounded-xl px-3 font-semibold transition', isActive ? 'bg-club/15 text-club' : 'text-mute hover:bg-panel2 hover:text-ink')
                }
              >
                <span aria-hidden>{n.icon}</span>
                {n.label}
              </NavLink>
            ))}
          </nav>
        </div>
        <BuildBadge />
      </aside>

      <main className="min-w-0 flex-1 px-4 pb-40 pt-4 md:px-8 md:pb-16 md:pt-8">
        <div className="mb-4 flex items-center gap-3 md:hidden">
          <Crest {...club} size={36} />
          <div className="display truncate text-lg font-bold">{club.name}</div>
        </div>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/rosa" element={<Rosa />} />
          <Route path="/mercato" element={<Mercato />} />
          <Route path="/match" element={<MatchDay />} />
          <Route path="/campionato" element={<Campionato />} />
          <Route path="/impostazioni" element={<Impostazioni />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      {/* Navigazione mobile */}
      <nav className="safe-b fixed inset-x-0 bottom-0 z-30 grid grid-cols-6 border-t border-line bg-panel/95 backdrop-blur md:hidden">
        {NAV.map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            end={n.end}
            className={({ isActive }) => cx('flex min-h-14 flex-col items-center justify-center gap-0.5 text-[10px] font-semibold', isActive ? 'text-club' : 'text-mute')}
          >
            <span className="text-lg leading-none" aria-hidden>
              {n.icon}
            </span>
            {n.label}
          </NavLink>
        ))}
      </nav>
      <BuildBadge className="fixed bottom-[calc(3.5rem+env(safe-area-inset-bottom)+0.5rem)] left-2 z-40 md:hidden" />
    </div>
  )
}
