import { useEffect, useState } from 'react'
import { getT } from '../i18n/runtime'
import { justFinished } from '../lib/finished'
import type { BeamTransfer } from '../lib/files'
import { useBeamStore } from '../stores/beamStore'

// Says when a file has arrived, gone or broken off. A short notice on the page,
// and, for someone who has gone to another tab or put the phone down, the tab's
// title until they come back (and a buzz where the device can). No system
// notifications: those need a permission this does not warrant.

const SHOWN_MS = 5_000

// Read from the store's subscription, so in the language of that moment.
const line = (t: BeamTransfer): string =>
  getT()(t.status === 'failed' ? 'transfer.not_across' : t.dir === 'in' ? 'transfer.arrived' : 'transfer.been_sent', { name: t.name })

export default function FinishedNotice() {
  const [text, setText] = useState('')

  useEffect(() => {
    const title = document.title
    const restore = () => { if (!document.hidden) document.title = title }
    const stop = useBeamStore.subscribe((state, before) => {
      const finished = justFinished(before.transfers, state.transfers)
      const last = finished[finished.length - 1]
      if (!last) return
      setText(line(last))
      navigator.vibrate?.(200)
      if (document.hidden) document.title = `${last.status === 'failed' ? '✕' : '✓'} ${line(last)}`
    })
    document.addEventListener('visibilitychange', restore)
    return () => {
      stop()
      document.removeEventListener('visibilitychange', restore)
      document.title = title
    }
  }, [])

  useEffect(() => {
    if (!text) return
    const id = setTimeout(() => setText(''), SHOWN_MS)
    return () => clearTimeout(id)
  }, [text])

  // The live region is always there: one added along with its words is often
  // not read out.
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 bottom-6 z-40 flex justify-center px-4">
      {text && (
        <p
          data-testid="finished-notice"
          className="max-w-md truncate rounded-xl bg-slate-900 px-4 py-2.5 text-sm text-white shadow-lg dark:bg-slate-100 dark:text-slate-900"
        >
          {text}
        </p>
      )}
    </div>
  )
}
