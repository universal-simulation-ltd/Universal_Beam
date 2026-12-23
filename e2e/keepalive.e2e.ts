import { chromium, expect, test, type Browser, type Page } from '@playwright/test'

// A file that is still crossing dies with its tab, or with the device going to
// sleep. So while one is, leaving asks first and the screen is kept on, at both
// ends; and the moment it finishes or is cancelled, both let go. If the other
// device stops answering, this one lets go too, but ends nothing: a device that
// was only asleep comes back, and the file carries on.

async function openApp(browser: Browser, path = '/'): Promise<Page> {
  // Named, because a browser launched by the test itself isn't given it.
  const context = await browser.newContext({ baseURL: test.info().project.use.baseURL })
  await context.addInitScript(() => {
    const w = window as unknown as Record<string, unknown>

    // Count the screen locks held, in place of the browser's own: whether it
    // would grant one depends on the machine running this.
    const locks = { held: 0 }
    w.__locks = locks
    Object.defineProperty(navigator, 'wakeLock', {
      configurable: true,
      value: {
        request: async () => {
          locks.held += 1
          const lock = {
            released: false,
            release: async () => {
              if (!lock.released) locks.held -= 1
              lock.released = true
            },
          }
          return lock
        },
      },
    })

    // A disk that writes nothing until told to: the receiving end stays busy.
    const disk = new Promise<void>((resolve) => { w.__finishWriting = resolve })
    Object.defineProperty(window, 'showSaveFilePicker', {
      configurable: true,
      value: async () => ({
        createWritable: async () => ({ write: () => disk, close: async () => {}, abort: async () => {} }),
      }),
    })

    // A connection that has stopped draining: the sending end stays busy.
    const real = Object.getOwnPropertyDescriptor(RTCDataChannel.prototype, 'bufferedAmount')!
    Object.defineProperty(RTCDataChannel.prototype, 'bufferedAmount', {
      configurable: true,
      get(this: RTCDataChannel) {
        w.__channel = this
        return w.__stalled ? 1e9 : (real.get!.call(this) as number)
      },
    })
  })
  const page = await context.newPage()
  await page.goto(path)
  return page
}

async function pairTwo(browser: Browser, second = browser): Promise<[Page, Page]> {
  const a = await openApp(browser)
  const code = (await a.getByTestId('pair-code').innerText()).trim()
  const b = await openApp(second, `/?c=${code}`)
  for (const page of [a, b]) {
    await expect(page.getByTestId('status-pill')).toHaveAttribute('data-phase', 'connected', { timeout: 45_000 })
    // The browser never asks on a page nobody has touched.
    await page.getByRole('heading', { level: 1 }).click()
  }
  return [a, b]
}

const SILENT = "The other device isn't answering"

const locksHeld = (page: Page) =>
  page.evaluate(() => (window as unknown as { __locks: { held: number } }).__locks.held)

/** Try to leave for real. The question is answered "stay"; with no question,
 *  the page goes, so this is the last thing a test does with it. */
async function leavingAsks(page: Page): Promise<boolean> {
  let asked = false
  page.once('dialog', (dialog) => {
    asked = dialog.type() === 'beforeunload'
    void dialog.dismiss()
  })
  await page.goto('/?again').catch(() => {})
  return asked
}

async function offerFile(from: Page, to: Page): Promise<void> {
  await from.getByTestId('file-input').setInputFiles({
    name: 'keepalive.bin',
    mimeType: 'application/octet-stream',
    buffer: Buffer.alloc(256 * 1024, 7),
  })
  await expect(to.getByTestId('transfer-in')).toBeVisible({ timeout: 15_000 })
}

async function stalledTransfer(browser: Browser, second = browser): Promise<[Page, Page]> {
  const [a, b] = await pairTwo(browser, second)
  await a.evaluate(() => { (window as unknown as { __stalled: boolean }).__stalled = true })
  await offerFile(a, b)
  await b.getByTestId('accept-file').click()
  await expect(a.getByTestId('transfer-out')).toHaveAttribute('data-status', 'active')
  await expect(b.getByTestId('transfer-in')).toHaveAttribute('data-status', 'active')
  return [a, b]
}

test.describe('while a file is crossing', () => {
  test('the receiving end is protected until the file is saved, and an unanswered offer is not', async ({ browser }) => {
    const [a, b] = await pairTwo(browser)
    expect(await locksHeld(b)).toBe(0)
    await offerFile(a, b)
    expect(await locksHeld(a)).toBe(0)
    expect(await locksHeld(b)).toBe(0)

    await b.getByTestId('accept-file').click()
    await expect.poll(() => locksHeld(b)).toBe(1)
    expect(await leavingAsks(b)).toBe(true)
    await expect(b.getByTestId('transfer-in')).toHaveAttribute('data-status', 'active')

    await b.evaluate(() => (window as unknown as { __finishWriting(): void }).__finishWriting())
    await expect(b.getByTestId('transfer-in')).toHaveAttribute('data-status', 'done')
    await expect(a.getByTestId('transfer-out')).toHaveAttribute('data-status', 'done')
    for (const page of [a, b]) {
      await expect.poll(() => locksHeld(page)).toBe(0)
      expect(await leavingAsks(page)).toBe(false)
      await page.context().close()
    }
  })

  test('both ends are protected, and let go when it is cancelled', async ({ browser }) => {
    const [a, b] = await stalledTransfer(browser)
    for (const page of [a, b]) {
      await expect.poll(() => locksHeld(page)).toBe(1)
      expect(await leavingAsks(page)).toBe(true)
    }

    await a.getByTestId('transfer-out').getByRole('button', { name: /cancel/i }).click()
    for (const page of [a, b]) {
      await expect.poll(() => locksHeld(page)).toBe(0)
      expect(await leavingAsks(page)).toBe(false)
      await page.context().close()
    }
  })

  test('the end left behind lets go when the other device disappears', async ({ browser }) => {
    const [a, b] = await stalledTransfer(browser)
    await expect.poll(() => locksHeld(a)).toBe(1)

    await b.context().close()
    await expect(a.getByTestId('status-pill')).toHaveText(SILENT, { timeout: 45_000 })
    await expect.poll(() => locksHeld(a)).toBe(0)
    expect(await leavingAsks(a)).toBe(false)
    await a.context().close()
  })

  test('a device that was only asleep comes back, and the file finishes', async ({ browser }) => {
    test.skip(process.platform === 'win32', 'freezes the second browser with a Unix signal')
    test.setTimeout(150_000)
    // The second device is a browser of its own, so all of it can be frozen.
    const args = test.info().project.use.launchOptions?.args
    const server = await chromium.launchServer({ args })
    const pid = server.process().pid!
    try {
      const second = await chromium.connect(server.wsEndpoint())
      const [a, b] = await stalledTransfer(browser, second)
      await expect.poll(() => locksHeld(a)).toBe(1)

      process.kill(-pid, 'SIGSTOP')
      await expect(a.getByTestId('status-pill')).toHaveText(SILENT, { timeout: 45_000 })
      await expect.poll(() => locksHeld(a)).toBe(0)
      await expect(a.getByTestId('transfer-out')).toHaveAttribute('data-status', 'active')

      process.kill(-pid, 'SIGCONT')
      for (const page of [a, b]) {
        await expect(page.getByTestId('status-pill')).not.toHaveText(SILENT)
        await expect(page.getByTestId('status-pill')).toHaveAttribute('data-phase', 'connected')
        await expect.poll(() => locksHeld(page)).toBe(1)
      }

      await a.evaluate(() => {
        const w = window as unknown as { __stalled: boolean; __channel: RTCDataChannel }
        w.__stalled = false
        w.__channel.dispatchEvent(new Event('bufferedamountlow'))
      })
      await b.evaluate(() => (window as unknown as { __finishWriting(): void }).__finishWriting())
      await expect(b.getByTestId('transfer-in')).toHaveAttribute('data-status', 'done', { timeout: 45_000 })
      await expect(a.getByTestId('transfer-out')).toHaveAttribute('data-status', 'done')
      for (const page of [a, b]) await expect.poll(() => locksHeld(page)).toBe(0)
      await a.context().close()
    } finally {
      // A frozen browser can't be closed.
      try { process.kill(-pid, 'SIGCONT') } catch { /* already gone */ }
      await server.close()
    }
  })
})
