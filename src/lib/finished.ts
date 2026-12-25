// Which files have just arrived or gone, so the app can say so.

import type { BeamTransfer } from './files'

/** The transfers that finished, one way or the other, between two states of the
 *  list. Only what was actually crossing counts: a declined offer or a file
 *  cancelled while queued is something the user already knows. */
export function justFinished(
  before: Record<string, BeamTransfer>,
  after: Record<string, BeamTransfer>,
): BeamTransfer[] {
  if (before === after) return []
  return Object.values(after).filter((t) => {
    const was = before[t.id]?.status
    return (t.status === 'done' && was !== 'done') || (t.status === 'failed' && was === 'active')
  })
}
