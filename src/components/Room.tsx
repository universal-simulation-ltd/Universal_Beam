import { useT } from '../i18n'
import { useEffect, useRef, useState } from 'react'
import { GrowingTextarea, useFileDrop } from '@unisim/sdk'
import { useBeamStore } from '../stores/beamStore'
import { asSingleLink, canReadClipboard, readClipboard, writeClipboard } from '../lib/clipboard'
import { formatBytes, type BeamTransfer } from '../lib/files'
import { MEMORY_WARN_BYTES, supportsStreamingSave } from '../lib/fileSink'
import StatusPill from './StatusPill'
import { supportsFolderSave } from '../lib/folderSink'

// The connected view. Everything on this screen lives in memory in these two
// tabs and nowhere else: there is no history, no sync and no server-side copy,
// so closing the tab really is the delete button. The copy says so, because a
// user who assumes otherwise will be unpleasantly surprised later rather than
// now.
//
// Text and files share one timeline, ordered by when they happened — a file is
// something that was sent, not a different app bolted on the side.

type TimelineItem =
  | { kind: 'msg'; key: string; at: number; body: string; dir: 'in' | 'out' }
  | { kind: 'file'; key: string; at: number; t: BeamTransfer }

export default function Room() {
  const t = useT()
  const messages = useBeamStore((s) => s.messages)
  const transfers = useBeamStore((s) => s.transfers)
  const route = useBeamStore((s) => s.route)
  const phase = useBeamStore((s) => s.phase)
  const sas = useBeamStore((s) => s.sas)
  const send = useBeamStore((s) => s.send)
  const sendFiles = useBeamStore((s) => s.sendFiles)
  const newCode = useBeamStore((s) => s.newCode)
  const peerProtocol = useBeamStore((s) => s.peerProtocol)

  const live = phase === 'connected'
  // Null means "not decided yet" — warning during that window would flash a
  // scary sentence at every healthy pairing for the first few seconds.
  const legacyPeer = peerProtocol !== null && peerProtocol < 2
  const listEnd = useRef<HTMLLIElement>(null)

  // `clickToBrowse` off: this zone is the whole connected panel, and it already
  // contains a textarea and four buttons — making it one big button too would be
  // ambiguous for a mouse and wrong for a screen reader. The panel takes drops;
  // "Send a file" below opens the picker.
  const drop = useFileDrop({
    onFiles: sendFiles,
    clickToBrowse: false,
    disabled: !live || legacyPeer,
  })

  const timeline: TimelineItem[] = [
    ...messages.map((m): TimelineItem => ({ kind: 'msg', key: `m-${m.id}`, at: m.at, body: m.body, dir: m.dir })),
    ...Object.values(transfers).map((t): TimelineItem => ({ kind: 'file', key: `f-${t.id}`, at: t.at, t })),
  ].sort((a, b) => a.at - b.at)

  useEffect(() => {
    listEnd.current?.scrollIntoView({ block: 'end', behavior: 'smooth' })
  }, [timeline.length])

  return (
    <div className="space-y-6">
      <section
        {...drop.dropzoneProps}
        className={`rounded-2xl border bg-white p-6 transition dark:bg-slate-900 ${
          drop.over
            ? 'border-orange-400 ring-2 ring-orange-200 dark:ring-orange-900'
            : 'border-slate-200 dark:border-slate-700'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {t(live ? 'status.connected' : 'status.ended')}
            </h2>
            <p className="mt-1 max-w-prose text-sm text-slate-600 dark:text-slate-400">
              {t(live ? (route?.detail ?? 'room.connected_detail') : 'room.ended_detail')}
            </p>
            {live && sas && (
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                {t.rich('room.sas', {
                  code: (
                    <strong data-testid="sas" className="code-display font-semibold text-slate-700 dark:text-slate-200">
                      {sas}
                    </strong>
                  ),
                })}
              </p>
            )}
          </div>
          <StatusPill />
        </div>

        {live && legacyPeer && (
          <p
            data-testid="legacy-peer"
            className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-800 dark:bg-amber-950 dark:text-amber-200"
          >
            {t('room.legacy')}
          </p>
        )}

        <AcceptingAll />

        <Composer
          disabled={!live}
          filesDisabled={legacyPeer}
          onSend={send}
          onSendFiles={sendFiles}
        />
      </section>

      <section
        data-testid="messages"
        aria-live="polite"
        // The record of what crossed: the suite's Key box (BRANDING.md →
        // Boxes, C), the tab its heading.
        className="u-box u-box--key border-slate-200 bg-white px-4 pb-4 pt-7 sm:px-6 sm:pb-6 dark:border-slate-700 dark:bg-slate-900"
      >
        <h2 className="u-box__key">{t('room.history')}</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {t('room.history_note')}
        </p>

        {timeline.length === 0 ? (
          // Nothing in frame yet: an empty Viewfinder (BRANDING.md → Boxes,
          // D · empty), all four corners muted and no outline.
          <p className="u-box u-box--frame u-box--empty mt-4 px-4 py-6 text-sm text-slate-500 dark:text-slate-400">
            {t('room.empty')}
          </p>
        ) : (
          <ul className="mt-4 max-h-[26rem] space-y-3 overflow-y-auto pr-1">
            {timeline.map((item) =>
              item.kind === 'msg' ? (
                <MessageRow key={item.key} body={item.body} dir={item.dir} at={item.at} />
              ) : (
                <TransferRow key={item.key} t={item.t} />
              ),
            )}
            <li ref={listEnd} aria-hidden="true" className="mt-0" />
          </ul>
        )}
      </section>

      <div className="flex justify-end">
        <button
          type="button"
          // A fresh code with its room open. Only closing the session would leave
          // a pairing card on screen with a code that nobody is listening on.
          onClick={newCode}
          data-testid="disconnect"
          className="u-btn u-btn--sm"
        >
          {t(live ? 'room.disconnect' : 'room.start_over')}
        </button>
      </div>
    </div>
  )
}

/** While files are being taken without asking, say so, and offer the way out. */
function AcceptingAll() {
  const t = useT()
  const autoAccept = useBeamStore((s) => s.autoAccept)
  const stop = useBeamStore((s) => s.stopAccepting)
  if (!autoAccept) return null

  return (
    <div
      data-testid="accepting-all"
      className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs leading-relaxed text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200"
    >
      <span className="min-w-0 break-words">
        {autoAccept.kind === 'folder'
          ? t('room.accepting_folder', { folder: autoAccept.dir.name })
          : t('room.accepting_downloads')}
      </span>
      <button type="button" onClick={stop} data-testid="stop-accepting" className="u-btn u-btn--sm">
        {t('room.stop')}
      </button>
    </div>
  )
}

function Composer({
  disabled,
  filesDisabled,
  onSend,
  onSendFiles,
}: {
  disabled: boolean
  /** Text can still cross, but this peer cannot take a file. */
  filesDisabled: boolean
  onSend: (body: string) => boolean
  onSendFiles: (files: Iterable<File>) => void
}) {
  const t = useT()
  const [draft, setDraft] = useState('')
  const [pasteHint, setPasteHint] = useState(false)
  const ref = useRef<HTMLTextAreaElement>(null)
  const noFiles = disabled || filesDisabled
  // Only the input and `open()` are used here — the drop target is the whole
  // panel above, not this row of buttons.
  const picker = useFileDrop({ onFiles: onSendFiles, clickToBrowse: false, disabled: noFiles })

  function submit() {
    if (disabled) return
    if (onSend(draft)) setDraft('')
  }

  async function paste() {
    const text = await readClipboard()
    if (text === null) {
      // Firefox has no readText() at all, and elsewhere the user can decline.
      // Say what to press instead of failing silently.
      setPasteHint(true)
      ref.current?.focus()
      return
    }
    setPasteHint(false)
    setDraft((d) => (d ? `${d}\n${text}` : text))
    ref.current?.focus()
  }

  return (
    <div className="mt-5">
      <GrowingTextarea
        textareaRef={ref}
        value={draft}
        disabled={disabled}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          // A touch keyboard has no Shift+Enter: there Enter starts a new line,
          // and the Send button sends.
          if (e.key === 'Enter' && !e.shiftKey && !window.matchMedia('(pointer: coarse)').matches) {
            e.preventDefault()
            submit()
          }
        }}
        rows={4}
        placeholder={t('room.placeholder')}
        aria-label={t('room.text_label')}
        data-testid="composer"
        className="w-full resize-y rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-200 disabled:bg-slate-50 disabled:text-slate-400 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-100 dark:focus:ring-orange-900 dark:disabled:bg-slate-900"
      />

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={submit}
          disabled={disabled || !draft.trim()}
          data-testid="send"
          className="u-btn u-btn--primary"
        >
          <span className="u-btn__key" aria-hidden>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 2 11 13M22 2l-7 20-4-9-9-4z" />
            </svg>
          </span>
          {t('room.send')}
        </button>
        <input {...picker.inputProps} className="hidden" data-testid="file-input" />
        <button
          type="button"
          onClick={picker.open}
          disabled={noFiles}
          title={filesDisabled ? t('room.send_file_old') : undefined}
          data-testid="send-file"
          className="u-btn"
        >
          {t('room.send_file')}
        </button>
        {canReadClipboard() && (
          <button
            type="button"
            onClick={() => { void paste() }}
            disabled={disabled}
            data-testid="paste"
            className="u-btn"
          >
            {t('room.paste')}
          </button>
        )}
        {/* Keyboard and dragging, so not for a touch screen. */}
        <span className="ml-auto text-xs text-slate-500 pointer-coarse:hidden dark:text-slate-400">
          {t(filesDisabled ? 'room.keys' : 'room.keys_drop')}
        </span>
      </div>

      {pasteHint && (
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
          {t('room.paste_hint')}
        </p>
      )}
    </div>
  )
}

function MessageRow({ body, dir, at }: { body: string; dir: 'in' | 'out'; at: number }) {
  const t = useT()
  const [copied, setCopied] = useState(false)
  const link = asSingleLink(body)

  useEffect(() => {
    if (!copied) return
    const t = setTimeout(() => setCopied(false), 1800)
    return () => clearTimeout(t)
  }, [copied])

  const time = new Date(at).toLocaleTimeString(t.locale, { hour: '2-digit', minute: '2-digit' })

  return (
    <li
      data-testid={dir === 'in' ? 'message-in' : 'message-out'}
      className={`rounded-xl border px-4 py-3 ${
        dir === 'in'
          ? 'border-emerald-200 bg-emerald-50/60 dark:border-emerald-900 dark:bg-emerald-950/40'
          : 'border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60'
      }`}
    >
      <div className="flex items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
        <span className="font-medium">{t(dir === 'in' ? 'room.received' : 'room.sent')}</span>
        <span>{time}</span>
      </div>
      <p className="mt-1.5 break-words whitespace-pre-wrap text-sm text-slate-900 dark:text-slate-100">
        {body}
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => { void writeClipboard(body).then(setCopied) }}
          className="u-btn u-btn--sm"
        >
          {t(copied ? 'room.copied' : 'room.copy')}
        </button>
        {link && (
          <a
            href={link}
            target="_blank"
            rel="noreferrer noopener"
            className="u-btn u-btn--sm"
          >
            {t('room.open_link')}
          </a>
        )}
      </div>
    </li>
  )
}

// One file transfer, whatever state it is in. The row IS the progress UI, the
// accept prompt and the receipt, so a transfer never jumps around the screen
// as it moves through its life.
function TransferRow({ t }: { t: BeamTransfer }) {
  const tr = useT()
  const acceptTransfer = useBeamStore((s) => s.acceptTransfer)
  const declineTransfer = useBeamStore((s) => s.declineTransfer)
  const cancelTransfer = useBeamStore((s) => s.cancelTransfer)
  const acceptAllToFolder = useBeamStore((s) => s.acceptAllToFolder)
  const acceptAll = useBeamStore((s) => s.acceptAll)

  const time = new Date(t.at).toLocaleTimeString(tr.locale, { hour: '2-digit', minute: '2-digit' })
  const pct = t.size > 0 ? Math.min(100, Math.round((t.bytes / t.size) * 100)) : 100
  const incomingOffer = t.dir === 'in' && t.status === 'offered'
  // The Firefox/Safari honesty: no streaming save means the whole file sits in
  // memory until it is handed over as a download. Say so BEFORE the transfer.
  const memoryWarning = incomingOffer && !supportsStreamingSave() && t.size >= MEMORY_WARN_BYTES

  const statusLine: string =
    t.status === 'queued' ? tr('transfer.queued')
    : t.status === 'offered' ? tr(t.dir === 'out' ? 'transfer.waiting_accept' : 'transfer.offered')
    : t.status === 'active' ? tr('transfer.progress', { done: formatBytes(t.bytes), total: formatBytes(t.size) })
    : t.status === 'done' ? (t.dir === 'out' ? tr('transfer.done_sent') : t.folder ? tr('transfer.done_folder', { folder: t.folder }) : tr(t.savedAs === 'disk' ? 'transfer.done_disk' : 'transfer.done_downloads'))
    : t.status === 'declined' ? tr(t.dir === 'out' ? 'transfer.declined_by_them' : 'transfer.declined')
    : t.status === 'cancelled' ? tr('transfer.cancelled')
    : tr(t.error ?? 'transfer.failed')

  return (
    <li
      data-testid={t.dir === 'in' ? 'transfer-in' : 'transfer-out'}
      data-status={t.status}
      className={`rounded-xl border px-4 py-3 ${
        t.dir === 'in'
          ? 'border-emerald-200 bg-emerald-50/60 dark:border-emerald-900 dark:bg-emerald-950/40'
          : 'border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60'
      }`}
    >
      <div className="flex items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
        <span className="font-medium">{tr(t.dir === 'in' ? 'transfer.incoming' : 'transfer.outgoing')}</span>
        <span>{time}</span>
      </div>

      <p className="mt-1.5 flex flex-wrap items-baseline gap-x-2 text-sm">
        <span className="min-w-0 break-all font-medium text-slate-900 dark:text-slate-100">{t.name}</span>
        <span className="text-xs text-slate-500 dark:text-slate-400">{formatBytes(t.size)}</span>
      </p>

      {t.status === 'active' && (
        <div className="mt-2" data-testid="transfer-progress">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
            <div
              className="h-full rounded-full bg-orange-500 transition-[width] duration-200"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      )}

      <p
        className={`mt-1.5 text-xs ${
          t.status === 'failed'
            ? 'text-rose-700 dark:text-rose-300'
            : 'text-slate-600 dark:text-slate-400'
        }`}
      >
        {statusLine}
      </p>

      {memoryWarning && (
        <p className="mt-1.5 rounded-lg bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-800 dark:bg-amber-950 dark:text-amber-200">
          {tr('transfer.memory', { size: formatBytes(t.size) })}
        </p>
      )}

      <div className="mt-2 flex flex-wrap gap-2">
        {incomingOffer && (
          <>
            <button
              type="button"
              onClick={() => { void acceptTransfer(t.id) }}
              data-testid="accept-file"
              className="u-btn u-btn--soft u-btn--sm"
            >
              {tr(supportsStreamingSave() ? 'transfer.save' : 'transfer.accept')}
            </button>
            <button
              type="button"
              onClick={() => { if (supportsFolderSave()) void acceptAllToFolder(t.id); else acceptAll(t.id) }}
              data-testid="accept-all"
              className="u-btn u-btn--sm"
            >
              {tr(supportsFolderSave() ? 'transfer.save_all' : 'transfer.accept_all')}
            </button>
            <button
              type="button"
              onClick={() => declineTransfer(t.id)}
              data-testid="decline-file"
              className="u-btn u-btn--sm"
            >
              {tr('transfer.decline')}
            </button>
          </>
        )}
        {(t.status === 'active' || t.status === 'queued' || (t.dir === 'out' && t.status === 'offered')) && (
          <button
            type="button"
            onClick={() => cancelTransfer(t.id)}
            data-testid="cancel-file"
            className="u-btn u-btn--sm"
          >
            {tr('transfer.cancel')}
          </button>
        )}
      </div>
    </li>
  )
}
