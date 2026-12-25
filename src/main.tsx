// Practice mode (SDK 0.274.0+): must run before anything reads storage.
import '@unisim/sdk/practice-boot'
import React from 'react'
import ReactDOM from 'react-dom/client'
import { UniversalProvider, installBoxStyles, installButtonStyles } from '@unisim/sdk'
import App from './App'
import { I18nRoot } from './i18n'
import './index.css'

// Noticing that this tab has gone stale used to live here, as a
// `controllerchange` listener. It moved into the SDK (`useAppUpdate`) once it
// turned out to be true of every Universal App rather than of Beam — same
// service-worker behaviour, same silence. See components/UpdateBanner.tsx for
// the two parts that are still Beam's own.

// Universal Beam moves text peer-to-peer and writes nothing to Supabase. We
// still mount <UniversalProvider> so the shared navbar works.
//
// No accounts (privacy audit 2026-10-12): `noAccounts: true` drops the
// profile icon and account rows from the navbar, and <UsageTracker /> is gone,
// so there are no per-account usage events. Since SDK 0.211.0 it no longer
// keeps people signed out: a suite session the browser already holds is read
// and followed (their Global Tuning comes with them), and Tune this app offers
// a discreet Sign in. The SDK's user count was retired in
// 0.187.0, and `noAccounts` also keeps its anonymous daily open count off, so
// nothing about Beam's visitors goes to Supabase. Said on the Honesty panel —
// change both together.
//
// The fallback is the REAL public suite project (publishable anon key — safe to
// ship; RLS is the security boundary). Env overrides.
//
// ⚠️ 'beam' AND THE product_code ENUM — read before shipping.
//
// `useUsageTracker()` inserts into usage_events with `product: config.product`,
// and product_code is a Postgres ENUM. A value that isn't in the enum makes
// every insert FAIL — silently, and only for SIGNED-IN visitors, so the app
// looks perfect in the state most people use it in. That is not hypothetical:
// Universal Converter and Universal USB both shipped that way and lost every
// usage event from launch until migration 0107 caught it. There is no backfill.
//
// STATUS 2026-08-05 — both halves are now DONE, which is why there is no cast
// on the `product` line below:
//
//   1. `alter type product_code add value if not exists 'beam';` landed in
//      backoffice/universal-platform as its own migration and is applied to
//      prod. (It had to be its own migration — Postgres will not let a newly
//      added enum value be USED in the transaction that adds it.)
//   2. 'beam' is in `ProductCode` (packages/sdk/src/types.ts), in
//      `SuiteProductId` (packages/sdk/src/SuiteSwitcher.tsx) and in
//      `UNIVERSAL_APP_PRODUCTS` (packages/sdk/src/provider.tsx, so language
//      preference is scoped to the open-source apps rather than carrying over
//      into the Assess suite). Shipped in @unisim/sdk 0.85.0.
//
// So `product: 'beam'` below type-checks *because the union really contains it*
// — not because a cast talked the compiler out of an objection. Never write
// `as unknown as ProductCode` in this repo: that cast is exactly what let the
// Converter/USB bug survive to production. If the type ever fights you here,
// the type is telling you the enum is missing a value — go add it.
//
// One thing 'beam' is still missing: an entry in the SDK's
// DEFAULT_UNIVERSAL_APPS_PRODUCTS catalogue, which is where the navbar reads
// the product's display name from. Until the SDK ships one, App.tsx passes a
// local catalogue (see lib/catalogue.tsx).

const universalConfig = {
  supabaseUrl: import.meta.env.VITE_PLATFORM_SUPABASE_URL || 'https://rygfxgalojojppxmhddo.supabase.co',
  supabaseAnonKey: import.meta.env.VITE_PLATFORM_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJ5Z2Z4Z2Fsb2pvanBweG1oZGRvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzg3NTY4MjUsImV4cCI6MjA5NDMzMjgyNX0.hLy_vt9vY_rdPKF3nL32yAuMCD604E3CH5VM7D7CaNE',
  product: 'beam' as const,
  noAccounts: true,
  cookieDomain: import.meta.env.PROD ? '.unisim.co.uk' : undefined,
}

// The suite's key buttons (SDK 0.216, BRANDING.md → Buttons), used as
// `u-btn` class strings. Beam has no tab trays, so no installTabStyles().
installButtonStyles()
// The suite's box marks (BRANDING.md → Boxes), also as class strings
// (u-box u-box--key / --frame): the sheet goes in once.
installBoxStyles()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <UniversalProvider config={universalConfig}>
      <I18nRoot>
        <App />
      </I18nRoot>
    </UniversalProvider>
  </React.StrictMode>
)
