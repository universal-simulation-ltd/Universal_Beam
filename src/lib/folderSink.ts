// "Save every file into one folder": the receiver picks a folder once, and each
// file the paired device sends after that streams straight into it.
//
// The name of each file comes from the other device, and the folder is one of
// the user's own, so two rules hold here: a name can never reach outside the
// folder, and nothing already in the folder is ever written over.

import type { FileSink } from './files'

export interface FileHandleLike {
  createWritable(): Promise<{
    write(data: ArrayBuffer): Promise<void>
    close(): Promise<void>
    abort(): Promise<void>
  }>
}

/** The slice of FileSystemDirectoryHandle used here (WICG, not yet in TS's dom lib). */
export interface DirectoryLike {
  name: string
  getFileHandle(name: string, options?: { create?: boolean }): Promise<FileHandleLike>
  removeEntry(name: string): Promise<void>
}

declare global {
  interface Window {
    showDirectoryPicker?: (options?: { mode?: 'readwrite' }) => Promise<DirectoryLike>
  }
}

/** Chrome and Edge only. `typeof`, not `in`: tests knock it out with undefined. */
export function supportsFolderSave(): boolean {
  return typeof window !== 'undefined' && typeof window.showDirectoryPicker === 'function'
}

/** Ask for a folder. MUST be called straight from a click. Null if the dialog was
 *  closed or the folder was refused: the offer then stays on screen. */
export async function pickFolder(): Promise<DirectoryLike | null> {
  try {
    return await window.showDirectoryPicker!({ mode: 'readwrite' })
  } catch {
    return null
  }
}

/** Room left under the 255-byte limit of most disks for " (999)". */
const MAX_NAME_BYTES = 240

/** A sender's file name, made safe to create inside a folder. */
export function safeName(name: string): string {
  // eslint-disable-next-line no-control-regex
  let out = name.replace(/[\\/:*?"<>|\u0000-\u001f\u007f]/g, '_').trim()
  // No hidden files, and no "." or "..". Windows refuses a trailing dot or space.
  out = out.replace(/^\.+/, '').replace(/[. ]+$/, '')
  if (/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(out)) out = `_${out}`
  const bytes = (s: string) => new TextEncoder().encode(s).length
  if (bytes(out) > MAX_NAME_BYTES) {
    const [stem, ext] = splitName(out)
    const chars = Array.from(stem)
    const tail = bytes(ext) < 40 ? ext : ''
    while (chars.length && bytes(chars.join('') + tail) > MAX_NAME_BYTES) chars.pop()
    out = chars.join('') + tail
  }
  return out || 'file'
}

function splitName(name: string): [string, string] {
  const dot = name.lastIndexOf('.')
  return dot > 0 ? [name.slice(0, dot), name.slice(dot)] : [name, '']
}

/** `name`, or "name (2)" and so on: the first that nothing in the folder has. */
export async function freeName(dir: DirectoryLike, name: string): Promise<string | null> {
  const [stem, ext] = splitName(name)
  for (let n = 1; n < 1000; n += 1) {
    const candidate = n === 1 ? name : `${stem} (${n})${ext}`
    try {
      await dir.getFileHandle(candidate)
    } catch (e) {
      const kind = (e as { name?: string }).name
      if (kind === 'NotFoundError') return candidate
      // A folder with that name is in the way; anything else is not about the name.
      if (kind !== 'TypeMismatchError') return null
    }
  }
  return null
}

/** A sink for one new file in the folder, or null if it cannot be created (the
 *  folder has gone, or the browser refuses that kind of name). */
export async function createFolderSink(dir: DirectoryLike, offered: string): Promise<FileSink | null> {
  const name = await freeName(dir, safeName(offered))
  if (!name) return null
  // Only ever removes the file made just below, which is still empty on disk.
  const remove = async () => { try { await dir.removeEntry(name) } catch { /* already gone */ } }
  let writable: Awaited<ReturnType<FileHandleLike['createWritable']>>
  try {
    const handle = await dir.getFileHandle(name, { create: true })
    writable = await handle.createWritable()
  } catch {
    await remove()
    return null
  }
  return {
    kind: 'disk',
    folder: dir.name,
    name,
    write: (chunk) => writable.write(chunk),
    close: () => writable.close(),
    abort: async () => {
      try { await writable.abort() } catch { /* already gone */ }
      await remove()
    },
  }
}
