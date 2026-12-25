import { describe, expect, it } from 'vitest'
import type { BeamTransfer } from './files'
import { justFinished } from './finished'

const t = (status: BeamTransfer['status']): Record<string, BeamTransfer> => ({
  a: { id: 'a', dir: 'in', name: 'a', size: 1, mime: '', at: 0, status, bytes: 0 },
})

describe('justFinished', () => {
  it('says so once, when a file lands or breaks off', () => {
    expect(justFinished(t('active'), t('done'))).toHaveLength(1)
    expect(justFinished(t('active'), t('failed'))).toHaveLength(1)
    expect(justFinished(t('done'), t('done'))).toHaveLength(0)
  })
  it('stays quiet about what the user did or never saw start', () => {
    expect(justFinished(t('offered'), t('declined'))).toHaveLength(0)
    expect(justFinished(t('active'), t('cancelled'))).toHaveLength(0)
    expect(justFinished(t('offered'), t('failed'))).toHaveLength(0)
  })
})
