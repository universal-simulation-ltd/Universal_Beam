import { expect, test, type Browser, type Page } from '@playwright/test'

// Leaving a session: both ends must land somewhere that still works.

async function openApp(browser: Browser, path = '/'): Promise<Page> {
  const page = await (await browser.newContext()).newPage()
  await page.goto(path)
  return page
}

test('disconnecting gives a new code that can be joined', async ({ browser }) => {
  const a = await openApp(browser)
  const code = (await a.getByTestId('pair-code').innerText()).trim()
  const b = await openApp(browser, `/?c=${code}`)
  for (const page of [a, b]) {
    await expect(page.getByTestId('status-pill')).toHaveAttribute('data-phase', 'connected', { timeout: 45_000 })
  }

  await a.getByTestId('disconnect').click()
  await expect(a.getByTestId('status-pill')).toHaveAttribute('data-phase', 'waiting')
  const next = (await a.getByTestId('pair-code').innerText()).trim()
  expect(next).not.toBe(code)

  // The end left behind says what happened, not where the text used to go.
  await expect(b.getByText('The other device disconnected.')).toBeVisible({ timeout: 45_000 })

  const c = await openApp(browser, `/?c=${next}`)
  await expect(a.getByTestId('status-pill')).toHaveAttribute('data-phase', 'connected', { timeout: 45_000 })
  for (const page of [a, b, c]) await page.context().close()
})
