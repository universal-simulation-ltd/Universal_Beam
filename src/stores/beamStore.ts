import { create } from 'zustand'
import { BeamSession, type BeamMessage, type BeamPhase, type BeamRole } from '../lib/rtc'
import type { BeamFailure, BeamRoute } from '../lib/diagnose'
import { isFinished, type BeamTransfer } from '../lib/files'
import { createDiskSink, createMemorySink, MEMORY_WARN_BYTES, supportsStreamingSave } from '../lib/fileSink'
import { createFolderSink, pickFolder, type DirectoryLike } from '../lib/folderSink'
import { isValidCode, mintCode, normaliseCode } from '../lib/code'

// One session at a time, held outside the store: it is an object with sockets
// and timers, not state, and putting it in the store would tempt React into
// treating it as a value to diff.
let session: BeamSession | null = null

/** Where files go without asking, once the user has said "all of them": into a
 *  folder they chose, or (where a page cannot have one) the downloads. */
export type AutoAccept = { kind: 'folder'; dir: DirectoryLike } | { kind: 'downloads' }

interface BeamState {
  code: string
  role: BeamRole
  phase: BeamPhase
  signalling: boolean
  route: BeamRoute | null
  failure: BeamFailure | null
  messages: BeamMessage[]
  /** File transfers by id, both directions — rendered merged into the session
   *  timeline. Insertion order is arrival order, which is what we render. */
  transfers: Record<string, BeamTransfer>
  /** The six-digit safety number both devices should agree on. Null until the
   *  channel is up, and null if a fingerprint could not be read. */
  sas: string | null
  /** True when the code came from a scanned link rather than being minted here. */
  joinedFromLink: boolean
  /** The peer's protocol version, or null while it is still undecided. `1` is
   *  a build that predates files and will swallow a file offer in silence. */
  peerProtocol: number | null
  /** Connected, but the other device has stopped answering: asleep, out of
   *  range, or gone. It may yet come back, so nothing has ended. */
  peerSilent: boolean

  setCode(raw: string): void
  newCode(): void
  /** Take a code read off the OTHER device and connect to it. */
  joinCode(raw: string): void
  connect(): void
  disconnect(): void
  send(body: string): boolean
  sendFiles(files: Iterable<File>): void
  /** Accept an incoming offer. Must be called from the click itself — on
   *  Chrome/Edge it opens the save dialog, which needs the user's activation. */
  acceptTransfer(id: string): Promise<void>
  declineTransfer(id: string): void
  /** Set for this connection only, and only by the user. */
  autoAccept: AutoAccept | null
  /** Accept this offer and every later one into one folder. Call from the click:
   *  it opens the folder picker. */
  acceptAllToFolder(id: string): Promise<void>
  /** Accept this offer and every later one into the downloads. */
  acceptAll(id: string): void
  stopAccepting(): void
  cancelTransfer(id: string): void
  /** Empty the session list: the text, and any file that has finished one way
   *  or another. A file still on its way keeps its row. */
  clearSession(): void
}

export const useBeamStore = create<BeamState>((set, get) => ({
  code: '',
  role: 'host',
  phase: 'idle',
  signalling: false,
  route: null,
  failure: null,
  messages: [],
  transfers: {},
  sas: null,
  joinedFromLink: false,
  peerProtocol: null,
  peerSilent: false,
  autoAccept: null,

  setCode(raw) {
    if (get().phase !== 'idle' && get().phase !== 'failed' && get().phase !== 'ended') return
    set({ code: normaliseCode(raw) })
  },

  newCode() {
    get().disconnect()
    set({ code: mintCode(), role: 'host', joinedFromLink: false, messages: [], transfers: {}, failure: null, route: null })
    get().connect()
  },

  joinCode(raw) {
    const code = normaliseCode(raw)
    if (!isValidCode(code)) return
    get().disconnect()
    // 'guest' is a label the room echoes to the peer and nothing more — the
    // actual offer/answer roles are settled by BeamSession's nonce tie-break,
    // so two devices that both called themselves 'guest' still connect.
    set({ code, role: 'guest', joinedFromLink: false, messages: [], transfers: {}, failure: null, route: null })
    get().connect()
  },

  connect() {
    const { code, role } = get()
    if (!isValidCode(code)) return
    session?.close()
    set({ phase: 'idle', failure: null, route: null, signalling: false, sas: null, peerProtocol: null, peerSilent: false, autoAccept: null })

    session = new BeamSession(code, role, {
      // "Accept everything" was said to the device on the other end of this
      // connection, so it ends with it: never carried to whoever pairs next.
      onPhase: (phase) => set(phase === 'connected' ? { phase } : { phase, autoAccept: null }),
      onMessage: (msg) => set((s) => ({ messages: [...s.messages, msg] })),
      onFailure: (failure) => set({ failure }),
      onRoute: (route) => set({ route }),
      onSignalling: (signalling) => set({ signalling }),
      onTransfer: (t) => {
        set((s) => ({ transfers: { ...s.transfers, [t.id]: t } }))
        if (t.dir === 'in' && t.status === 'offered' && get().autoAccept) void takeOffer(t.id)
      },
      onSas: (sas) => set({ sas }),
      onPeerProtocol: (peerProtocol) => set({ peerProtocol }),
      onPeerSilent: (peerSilent) => set({ peerSilent }),
    })
    session.start()
  },

  disconnect() {
    session?.close()
    session = null
    set({ phase: 'idle', signalling: false, route: null, sas: null, peerProtocol: null, peerSilent: false, autoAccept: null })
  },

  send(body) {
    const trimmed = body.replace(/\s+$/, '')
    if (!trimmed) return false
    return session?.send(trimmed) != null
  },

  sendFiles(files) {
    for (const file of files) session?.sendFile(file)
  },

  async acceptTransfer(id) {
    const t = get().transfers[id]
    if (!t || t.status !== 'offered' || !session) return
    if (supportsStreamingSave()) {
      // The picker MUST be the first thing this click does — user activation
      // does not survive arbitrary awaits.
      const from = session
      const sink = await createDiskSink(t.name)
      if (!sink) {
        // Closing the save dialog declines nothing: the offer is still there,
        // with its own Decline button.
        return
      }
      // The connection, or the offer, can go while the dialog is open.
      if (session !== from) { void sink.abort(); return }
      session.acceptFile(id, sink)
      return
    }
    session.acceptFile(id, createMemorySink(t.name, t.mime))
  },

  async acceptAllToFolder(id) {
    const from = session
    if (!from || get().transfers[id]?.status !== 'offered') return
    // The picker first, as with the save dialog: it needs the click.
    const dir = await pickFolder()
    // Closing the picker declines nothing. The offer is still there.
    if (!dir || session !== from || get().phase !== 'connected') return
    set({ autoAccept: { kind: 'folder', dir } })
    await takeOffer(id)
  },

  acceptAll(id) {
    if (get().phase !== 'connected') return
    set({ autoAccept: { kind: 'downloads' } })
    void takeOffer(id)
  },

  stopAccepting() {
    set({ autoAccept: null })
  },

  declineTransfer(id) {
    session?.declineFile(id)
  },

  cancelTransfer(id) {
    session?.cancelTransfer(id)
  },

  clearSession() {
    set((s) => ({
      messages: [],
      transfers: Object.fromEntries(Object.entries(s.transfers).filter(([, t]) => !isFinished(t))),
    }))
  },
}))

/** Accept one offer the way "accept everything" says to. Leaves it on screen,
 *  for the user to answer by hand, whenever that cannot be done well. */
async function takeOffer(id: string): Promise<void> {
  const { autoAccept, transfers } = useBeamStore.getState()
  const t = transfers[id]
  const from = session
  if (!autoAccept || !from || !t || t.status !== 'offered') return

  if (autoAccept.kind === 'downloads') {
    // Held in memory until it lands, so a very large one still gets its warning
    // and a press of its own.
    if (t.size >= MEMORY_WARN_BYTES) return
    from.acceptFile(id, createMemorySink(t.name, t.mime))
    return
  }

  const sink = await createFolderSink(autoAccept.dir, t.name)
  if (!sink) return
  // Stopped, or a different connection, while the file was being made.
  if (session !== from || useBeamStore.getState().autoAccept !== autoAccept) {
    void sink.abort()
    return
  }
  // An offer answered or withdrawn in the meantime aborts the sink for us.
  from.acceptFile(id, sink)
}

/** Bootstrap from the URL. A scanned QR carries ?c=<CODE>, and the scanner
 *  joins as 'guest' so the two sides never both claim the same role — though
 *  BeamSession's nonce tie-break means it would still work if they did.
 *
 *  ⚠️ Idempotent on purpose. React StrictMode invokes mount effects twice in
 *  development, and a second call would open a SECOND socket on the same code.
 *  The rendezvous room caps at two peers (MAX_PEERS in
 *  opensource-portal/src/rendezvous.js), so our own two sockets would fill it
 *  and the real peer would be turned away with `409 room full` — a bug that
 *  appears only in dev and looks exactly like a network fault. */
let bootstrapped = false

export function initFromUrl(): void {
  if (bootstrapped) return
  bootstrapped = true

  const params = new URLSearchParams(window.location.search)
  const linked = normaliseCode(params.get('c') ?? '')
  if (isValidCode(linked)) {
    useBeamStore.setState({ code: linked, role: 'guest', joinedFromLink: true })
    useBeamStore.getState().connect()
    return
  }
  // No link: mint a fresh code and open the room immediately, so the QR on
  // screen is live the instant the page paints and the other device can scan
  // it without anyone pressing anything first.
  useBeamStore.setState({ code: mintCode(), role: 'host', joinedFromLink: false })
  useBeamStore.getState().connect()
}

/** The link encoded in the QR / shown for copying. */
export function joinUrl(code: string): string {
  const base = `${window.location.origin}${import.meta.env.BASE_URL}`
  return `${base}?c=${encodeURIComponent(code)}`
}
