import { describe, expect, it } from 'vitest'
import { createFolderSink, freeName, safeName, type DirectoryLike } from './folderSink'

function fakeDir(existing: string[] = []) {
  const files = new Set(existing)
  const dir: DirectoryLike = {
    name: 'Holiday',
    getFileHandle: async (name, options) => {
      if (!files.has(name)) {
        if (!options?.create) throw Object.assign(new Error(), { name: 'NotFoundError' })
        files.add(name)
      }
      return { createWritable: async () => ({ write: async () => {}, close: async () => {}, abort: async () => {} }) }
    },
    removeEntry: async (name) => { files.delete(name) },
  }
  return { dir, files }
}

describe('safeName', () => {
  it('keeps an ordinary name, accents and all', () => {
    expect(safeName('été à Paris (1).jpg')).toBe('été à Paris (1).jpg')
  })
  it('cannot reach outside the folder, hide itself or be empty', () => {
    expect(safeName('../../.ssh/authorized_keys')).not.toMatch(/[/\\]|^\./)
    expect(safeName('..')).toBe('file')
    expect(safeName('.htaccess')).toBe('htaccess')
    expect(safeName('a\u0000b\n.txt')).toBe('a_b_.txt')
    expect(safeName('CON.txt')).toBe('_CON.txt')
  })
  it('keeps the extension of a name too long for a disk', () => {
    const out = safeName(`${'é'.repeat(300)}.pdf`)
    expect(out.endsWith('.pdf')).toBe(true)
    expect(new TextEncoder().encode(out).length).toBeLessThanOrEqual(240)
  })
})

describe('saving into a folder', () => {
  it('never takes the name of something already there', async () => {
    const { dir } = fakeDir(['photo.jpg', 'photo (2).jpg'])
    expect(await freeName(dir, 'photo.jpg')).toBe('photo (3).jpg')
    expect(await freeName(dir, 'new.jpg')).toBe('new.jpg')
  })
  it('removes only its own file when a transfer is abandoned', async () => {
    const { dir, files } = fakeDir(['photo.jpg'])
    const sink = await createFolderSink(dir, 'photo.jpg')
    expect(sink?.name).toBe('photo (2).jpg')
    await sink!.abort()
    expect([...files]).toEqual(['photo.jpg'])
  })
  it('gives up rather than guess when the folder cannot be read', async () => {
    const dir: DirectoryLike = {
      name: 'gone',
      getFileHandle: async () => { throw Object.assign(new Error(), { name: 'NotAllowedError' }) },
      removeEntry: async () => {},
    }
    expect(await createFolderSink(dir, 'a.txt')).toBeNull()
  })
})
