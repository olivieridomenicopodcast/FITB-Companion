// Sincronizzazione del salvataggio con un file JSON nel repository (GitHub REST API, solo dal browser).
// Il token resta SOLO su questo dispositivo (localStorage) e non entra mai nel salvataggio.
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { snapshot, useStore } from '../store/store'
import type { SaveData } from '../store/types'

export interface SyncConfig {
  token: string
  owner: string
  repo: string
  branch: string
  path: string
}

interface SyncState extends SyncConfig {
  /** sha del file remoto all'ultima sincronizzazione riuscita */
  lastSha: string | null
  lastSyncAt: number | null
  set: (p: Partial<SyncConfig>) => void
  mark: (sha: string | null) => void
  clearToken: () => void
}

export const useSync = create<SyncState>()(
  persist(
    (set) => ({
      token: '',
      owner: 'olivieridomenicopodcast',
      repo: 'FITB-Companion',
      branch: 'ccr-e495e22c-f8aehl',
      path: 'saves/fitb-save.json',
      lastSha: null,
      lastSyncAt: null,
      set: (p) => set(p),
      mark: (sha) => set({ lastSha: sha, lastSyncAt: Date.now() }),
      clearToken: () => set({ token: '', lastSha: null }),
    }),
    { name: 'fitb-sync' },
  ),
)

export class SyncError extends Error {
  constructor(
    message: string,
    public kind: 'auth' | 'conflict' | 'network' | 'format' | 'config' | 'other' = 'other',
  ) {
    super(message)
  }
}

const enc = new TextEncoder()
const dec = new TextDecoder()
const toB64 = (s: string) => {
  let bin = ''
  enc.encode(s).forEach((b) => (bin += String.fromCharCode(b)))
  return btoa(bin)
}
const fromB64 = (b64: string) => {
  const bin = atob(b64.replace(/\s/g, ''))
  return dec.decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))
}

function cfg(): SyncConfig {
  const c = useSync.getState()
  if (!c.token) throw new SyncError('Inserisci prima il token GitHub nelle impostazioni.', 'config')
  if (!c.owner || !c.repo || !c.branch || !c.path) throw new SyncError('Configurazione repository incompleta.', 'config')
  return c
}

async function api(c: SyncConfig, method: string, body?: unknown): Promise<Response> {
  const url = `https://api.github.com/repos/${c.owner}/${c.repo}/contents/${c.path.split('/').map(encodeURIComponent).join('/')}${method === 'GET' ? `?ref=${encodeURIComponent(c.branch)}` : ''}`
  try {
    return await fetch(url, {
      method,
      headers: {
        Authorization: `Bearer ${c.token}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store',
    })
  } catch {
    throw new SyncError('Nessuna connessione o GitHub non raggiungibile.', 'network')
  }
}

async function explain(res: Response): Promise<SyncError> {
  let msg = ''
  try {
    msg = (await res.json()).message ?? ''
  } catch {
    /* ignore */
  }
  if (res.status === 401) return new SyncError('Token non valido o scaduto.', 'auth')
  if (res.status === 403) return new SyncError(`Accesso negato (${msg || 'permessi insufficienti o limite raggiunto'}). Il token deve avere "Contents: lettura e scrittura" su questo repository.`, 'auth')
  if (res.status === 404) return new SyncError('Repository o branch non trovato. Controlla nome, branch e permessi del token.', 'config')
  if (res.status === 409 || res.status === 422) return new SyncError('Il file remoto è cambiato nel frattempo.', 'conflict')
  return new SyncError(`Errore GitHub ${res.status}${msg ? `: ${msg}` : ''}`)
}

export interface Remote {
  sha: string
  data: SaveData
}

export function parseSave(text: string): SaveData {
  let data: SaveData
  try {
    data = JSON.parse(text)
  } catch {
    throw new SyncError('Il file non è un JSON valido.', 'format')
  }
  if (!data || data.version !== 1 || !Array.isArray(data.roster) || typeof data.matches !== 'object') {
    throw new SyncError('Il file non è un salvataggio di FITB Companion (versione non riconosciuta).', 'format')
  }
  return data
}

/** Legge il salvataggio remoto. null se il file non esiste ancora. */
export async function fetchRemote(): Promise<Remote | null> {
  const c = cfg()
  const res = await api(c, 'GET')
  if (res.status === 404) {
    // 404 può voler dire "file non esiste" oppure "repo/branch sbagliato": distinguiamo col messaggio
    let msg = ''
    try {
      msg = (await res.clone().json()).message ?? ''
    } catch {
      /* ignore */
    }
    if (/not found/i.test(msg) && !/branch|ref/i.test(msg)) return null
    throw await explain(res)
  }
  if (!res.ok) throw await explain(res)
  const json = await res.json()
  if (Array.isArray(json) || !json.content) throw new SyncError('Percorso del salvataggio non valido (è una cartella o un file troppo grande).', 'config')
  return { sha: json.sha as string, data: parseSave(fromB64(json.content)) }
}

/** Scrive il salvataggio locale sul repository. */
export async function pushSave(opts: { force?: boolean } = {}): Promise<string> {
  const c = cfg()
  const remote = await fetchRemote()
  if (remote && !opts.force && remote.sha !== useSync.getState().lastSha) {
    throw new SyncError('Sul repository c\'è un salvataggio diverso da quello che avevi scaricato.', 'conflict')
  }
  const body = {
    message: `Salvataggio FITB Companion (build ${__BUILD_NUMBER__})`,
    content: toB64(JSON.stringify(snapshot(), null, 2) + '\n'),
    branch: c.branch,
    ...(remote ? { sha: remote.sha } : {}),
  }
  const res = await api(c, 'PUT', body)
  if (!res.ok) throw await explain(res)
  const json = await res.json()
  const sha = json.content?.sha as string
  useSync.getState().mark(sha)
  return sha
}

const BACKUP_KEY = 'fitb-backups'

/** Copia di sicurezza locale (ultime 3) prima di sostituire i dati. */
export function backupLocal(reason: string) {
  try {
    const list: { at: number; reason: string; data: SaveData }[] = JSON.parse(localStorage.getItem(BACKUP_KEY) ?? '[]')
    list.unshift({ at: Date.now(), reason, data: snapshot() })
    localStorage.setItem(BACKUP_KEY, JSON.stringify(list.slice(0, 3)))
  } catch {
    /* quota piena: si prosegue comunque */
  }
}

export function listBackups(): { at: number; reason: string; data: SaveData }[] {
  try {
    return JSON.parse(localStorage.getItem(BACKUP_KEY) ?? '[]')
  } catch {
    return []
  }
}

/** Scarica il salvataggio remoto e lo applica (dopo una copia di sicurezza locale). */
export async function pullSave(): Promise<boolean> {
  const remote = await fetchRemote()
  if (!remote) return false
  backupLocal('Prima di scaricare dal repository')
  useStore.getState().loadSave(remote.data)
  useSync.getState().mark(remote.sha)
  return true
}

export function restoreBackup(i: number) {
  const b = listBackups()[i]
  if (b) useStore.getState().loadSave(b.data)
}
