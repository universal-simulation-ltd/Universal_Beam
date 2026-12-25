// The limitations, on the page rather than in a support article somewhere.
// Folded shut by default to keep the pairing screen short, but folded — not
// trimmed, not softened: every claim is one click away, and the list below
// stays complete regardless of how much of it is on screen at rest.
//
// Every claim here is scoped to the leg the user is actually on — the standing
// suite rule. Three sentences are deliberately absent, and must stay absent:
//
//   "Never leaves your network"  — false the moment the two devices are on
//                                  different networks, which is supported.
//   "No servers involved"        — a rendezvous server is always involved.
//   "Works offline"              — pairing needs the internet, always, even on
//                                  one Wi-Fi. This is the product's real limit.
//
// The LocalSend pointer is not modesty. If someone needs two laptops in a field
// with no internet, this app cannot do it and LocalSend can; sending them there
// costs nothing and is what makes the rest of the claims on this page credible.

import { useT } from '../i18n'

const ITEMS = [
  'direct', 'pairing', 'internet', 'networks', 'size', 'memory', 'servers', 'clipboard',
] as const

export default function Honesty() {
  const t = useT()
  return (
    <details
      data-testid="honesty-section"
      className="group rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-900"
    >
      <summary
        data-testid="honesty-toggle"
        className="flex cursor-pointer list-none items-center justify-between gap-3 outline-none focus-visible:ring-2 focus-visible:ring-orange-200 dark:focus-visible:ring-orange-900 [&::-webkit-details-marker]:hidden"
      >
        {/* ⚠️ The internet line lives in the SUMMARY, not in the panel below.
            Collapsing this section put the product's one real limitation behind
            a click, where a user who never opens it would never meet it — and
            it is precisely the thing they need before deciding Beam is the
            right tool. Content inside <details> but outside <summary> is hidden
            when closed, so "above the fold" here means "inside the summary".
            e2e/beam.e2e.ts asserts it is on the page unopened; keep it there. */}
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {t('honesty.heading')}
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {t('honesty.summary')}
          </p>
        </div>
        <svg
          viewBox="0 0 20 20"
          aria-hidden="true"
          className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-open:rotate-180"
        >
          <path
            d="M5 7.5 10 12.5 15 7.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </summary>
      <dl className="mt-4 grid gap-x-8 gap-y-5 sm:grid-cols-2">
        {ITEMS.map((item) => (
          <div key={item}>
            <dt className="text-sm font-medium text-slate-900 dark:text-slate-100">{t(`honesty.${item}_title`)}</dt>
            <dd className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {t(`honesty.${item}_body`)}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-5 text-xs text-slate-500 dark:text-slate-400">
        {t.rich('honesty.localsend', {
          link: (
            <a
              href="https://localsend.org"
              target="_blank"
              rel="noreferrer noopener"
              className="font-medium text-slate-700 underline underline-offset-2 hover:text-orange-700 dark:text-slate-300 dark:hover:text-orange-400"
            >
              LocalSend
            </a>
          ),
        })}
      </p>
    </details>
  )
}
