import { createHash, randomBytes } from 'node:crypto'
import { expect, test, type Browser, type Page } from '@playwright/test'

// "Save all to a folder", for real: two browsers, a real channel, and a real
// FileSystemDirectoryHandle. The folder is the origin's private one, handed back
// in place of the native picker, which no test can drive.

async function openApp(browser: Browser, path: string, folders: boolean): Promise<Page> {
  const context = await browser.newContext()
  await context.addInitScript((folders) => {
    Object.defineProperty(window, 'showSaveFilePicker', { value: undefined, configurable: true })
    Object.defineProperty(window, 'showDirectoryPicker', {
      configurable: true,
      value: folders ? () => navigator.storage.getDirectory() : undefined,
    })
  }, folders)
  const page = await context.newPage()
  await page.goto(path)
  return page
}

async function pairTwo(browser: Browser, folders: boolean): Promise<[Page, Page]> {
  const a = await openApp(browser, '/', folders)
  const code = (await a.getByTestId('pair-code').innerText()).trim()
  const b = await openApp(browser, `/?c=${code}`, folders)
  for (const page of [a, b]) {
    await expect(page.getByTestId('status-pill')).toHaveAttribute('data-phase', 'connected', { timeout: 45_000 })
  }
  return [a, b]
}

const file = (name: string, buffer: Buffer) => ({ name, mimeType: 'application/octet-stream', buffer })
const sha256 = (b: Buffer) => createHash('sha256').update(b).digest('hex')

/** Every file in the folder, by name, hashed. */
const folder = (page: Page) =>
  page.evaluate(async () => {
    const out: Record<string, string> = {}
    const root = await navigator.storage.getDirectory()
    const entries = (root as unknown as { entries(): AsyncIterable<[string, FileSystemFileHandle]> }).entries()
    for await (const [name, handle] of entries) {
      const bytes = await (await handle.getFile()).arrayBuffer()
      const hash = await crypto.subtle.digest('SHA-256', bytes)
      out[name] = Array.from(new Uint8Array(hash), (x) => x.toString(16).padStart(2, '0')).join('')
    }
    return out
  })

test('one press takes every file into the folder, and writes over nothing', async ({ browser }) => {
  const [a, b] = await pairTwo(browser, true)
  const first = randomBytes(1024 * 1024)
  const second = randomBytes(300 * 1024)
  const third = randomBytes(1000)

  await a.getByTestId('file-input').setInputFiles([file('photo.bin', first), file('photo.bin', second)])
  await b.getByTestId('accept-all').click()

  const done = b.locator('[data-testid="transfer-in"][data-status="done"]')
  await expect(done).toHaveCount(2)
  await expect(b.getByTestId('accepting-all')).toBeVisible()
  await expect(a.getByTestId('finished-notice')).toHaveText('photo.bin has been sent')
  await expect(b.getByTestId('finished-notice')).toHaveText('photo (2).bin has arrived')
  expect(await folder(b)).toEqual({ 'photo.bin': sha256(first), 'photo (2).bin': sha256(second) })

  // Stopped: the next one waits to be asked about again.
  await b.getByTestId('stop-accepting').click()
  await a.getByTestId('file-input').setInputFiles(file('later.bin', third))
  await expect(b.getByTestId('accept-file')).toBeVisible()
  expect(Object.keys(await folder(b))).toHaveLength(2)

  await a.context().close()
  await b.context().close()
})

test('a browser without folders accepts every file into the downloads', async ({ browser }) => {
  const [a, b] = await pairTwo(browser, false)
  const downloads: string[] = []
  b.on('download', (d) => downloads.push(d.suggestedFilename()))

  await a.getByTestId('file-input').setInputFiles([file('one.bin', randomBytes(2000)), file('two.bin', randomBytes(2000))])
  await b.getByTestId('accept-all').click()

  await expect(b.locator('[data-testid="transfer-in"][data-status="done"]')).toHaveCount(2)
  await expect.poll(() => downloads).toEqual(['one.bin', 'two.bin'])

  await a.context().close()
  await b.context().close()
})
