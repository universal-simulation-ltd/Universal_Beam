import { useEffect } from 'react'
import { UniversalAppsNavBar, useKeepAwake, useLeaveWarning } from '@unisim/sdk'
import AppMenu, { aboutThisApp } from './components/Header/AppMenu'
import { useT } from './i18n'
import ProductLogo from './components/Header/ProductLogo'
import PairCard from './components/PairCard'
import Room from './components/Room'
import FailureCard from './components/FailureCard'
import Honesty from './components/Honesty'
import FinishedNotice from './components/FinishedNotice'
import UpdateBanner from './components/UpdateBanner'
import { isTransferring } from './lib/files'
import { initFromUrl, useBeamStore } from './stores/beamStore'
// Beam DOES have a dark mode (class-driven `dark:` styles, see index.css). Tune
// this app's Colour scheme row is the only place to choose it, bound to this
// store; without it Tune this app said "Universal Beam is always light".
import { useThemeStore } from './stores/themeStore'

// The single page container. The navbar (via the SDK's `contentClassName`), the
// page body and the footer all share it, so the suite switcher lines up with
// the left edge of the page content — and the profile/changelog cluster with
// its right edge — at every breakpoint.
//
// Without this the navbar falls back to the SDK's standalone default: a fixed
// 1280px row with the profile cluster pinned 12px off the VIEWPORT edge. At
// 1440px that put the bar at 80–1360 over content at 208–1232, overhanging it
// by ~128px on each side. Universal PDF and Images are the pattern this copies.
export const CONTAINER = 'mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8'

const REPO_URL = 'https://github.com/universal-simulation-ltd/Universal_Beam'

const ABOUT = aboutThisApp()

export default function App() {
  const t = useT()
  const phase = useBeamStore((s) => s.phase)
  // The RESOLVED theme: the bar and its dropdowns are inline-styled, so
  // without it they stay light in a dark app.
  const theme = useThemeStore((s) => s.effective)

  // Mint a code (or pick one up from ?c=) and open the rendezvous room on first
  // paint, so the QR on screen is live before anyone presses anything.
  // initFromUrl() is idempotent — StrictMode's double-invoke would otherwise
  // open two sockets on the same code and the room caps at two peers, which
  // would lock the actual peer out with a 409.
  useEffect(() => {
    initFromUrl()
  }, [])

  // While a file is crossing, either way: closing this tab, or the device going
  // to sleep, ends it for both ends. Not while the other device isn't answering:
  // it may never come back, and this screen would stay on for nothing. Selected
  // as a boolean so the page doesn't re-render on every progress tick.
  const transferring = useBeamStore((s) => isTransferring(s.transfers) && !s.peerSilent)
  useLeaveWarning(transferring)
  useKeepAwake(transferring)

  const inRoom = phase === 'connected' || phase === 'ended'

  return (
    <div className="flex min-h-screen flex-col bg-slate-100 dark:bg-slate-950">
      <UniversalAppsNavBar
        // Signed in, the bar says whose it is: "Bradley’s Beam" ("James’ Beam",
        // "My Beam" with no name), and Tune this app gets the account area (James, 2026-11-10 rollout).
        // The account box is Tune this app ▸ Your Universal ID (Call me, App name — "Your …" or the
        // product's own name — email, the hub, Sign out), as BlackBook and PDF; no greeting in the bar
        // (James, 2026-10-30: "make this style the global rule").
        accountInTune
        // Only English says “’s”, and a name ending in s takes the apostrophe alone.
        personalTitle={(name) => {
          if (!name) return t('app.personal_title_mine')
          const title = t('app.personal_title', { name })
          return /s$/i.test(name.trim()) ? title.replace(`${name}’s`, `${name}’`) : title
        }}
        contentClassName={CONTAINER}
        product="beam"
        productLogo={<ProductLogo />}
        productHomeHref={import.meta.env.BASE_URL}
        actions={<AppMenu />}
        about={ABOUT}
        actionsLabel="Beam"
        theme={theme}
        themeStore={useThemeStore}
        suiteSwitcherIconSrc={`${import.meta.env.BASE_URL}unisim-icon.png`}
      />

      <main className={`${CONTAINER} flex-1 py-8`}>
        <header className="mb-8">
          <h1 className="text-2xl font-semibold text-slate-900 sm:text-3xl dark:text-slate-100">
            {t('app.heading')}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            {t('app.intro')}
          </p>
        </header>

        <div className="space-y-6">
          <UpdateBanner />
          {/* On failure the explanation goes ABOVE the pairing card, and the
              pairing card stays. Replacing it with the error would leave the
              user reading why it didn't work with no code, no QR and no join
              box to act on — a dead end, when every suggested fix ("same
              Wi-Fi", "try a hotspot") ends in trying again. */}
          {phase === 'failed' && <FailureCard />}
          {inRoom ? <Room /> : <PairCard />}
          <Honesty />
        </div>
      </main>

      <FinishedNotice />

      <footer className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className={`${CONTAINER} flex flex-row items-center gap-3 py-4 text-xs text-slate-500 sm:gap-4 dark:text-slate-400`}>
          <span>
            {t.rich('app.footer', {
              host: (
                <a
                  href="https://www.unisim.co.uk"
                  target="_blank"
                  rel="noreferrer"
                  className="text-slate-700 underline-offset-2 hover:text-orange-700 hover:underline dark:text-slate-300 dark:hover:text-orange-400"
                >
                  UNI SIM
                </a>
              ),
            })}
          </span>
          <a
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
            aria-label={t('app.github_label')}
            title={t('app.github_title')}
            className="ml-auto inline-flex shrink-0 items-center gap-1.5 text-slate-600 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5" aria-hidden="true">
              <path d="M12 .5C5.65.5.5 5.65.5 12.02c0 5.09 3.29 9.4 7.86 10.92.57.1.78-.25.78-.55 0-.27-.01-1-.02-1.96-3.2.69-3.87-1.54-3.87-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.7 1.25 3.36.95.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.18 1.18.92-.26 1.91-.39 2.89-.39.98 0 1.97.13 2.89.39 2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.8 1.18 1.82 1.18 3.08 0 4.42-2.69 5.39-5.26 5.68.41.35.77 1.05.77 2.12 0 1.53-.01 2.76-.01 3.14 0 .3.21.66.79.55 4.57-1.52 7.86-5.83 7.86-10.92C23.5 5.65 18.35.5 12 .5z" />
            </svg>
            <span className="hidden sm:inline">GitHub</span>
          </a>
        </div>
      </footer>
    </div>
  )
}
