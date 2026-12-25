/* eslint-disable react-refresh/only-export-components -- the translator hooks and helpers belong with I18nRoot; hot reload of this one file is not worth splitting it */
// The app's own translations: the same setup as Universal Painter's.
//
// The SDK's language (`useLanguage()`) is the one in use: this app's choice in
// Tune this app ▸ Language, else the suite's, else the device's, else English.
//
// English (en-GB, `en.ts`) is the source of truth and defines the shape; every
// other language is typed against it (`Draft`), so `tsc` fails on a misspelt or
// stale key. `i18n.test.ts` fails on a dropped placeholder or plural form, and
// `npm run i18n:check` also on a missing key.
//
// Keys are `<namespace>.<key>`. Placeholders are `{name}`. A plural is two (or
// more) keys sharing a stem, read through `t.plural(stem, count)`.
import { Fragment, useMemo, type ReactNode } from 'react'
import { useLanguage, SUPPORTED_LANGUAGES } from '@unisim/sdk'
import {
  fill,
  getT,
  intlLocale,
  lookup,
  makeBasicTranslator,
  registerLanguages,
  setActiveLanguage,
  type BasicTranslator,
  type Draft,
  type MessageKey,
  type Messages,
  type PluralKey,
  type Vars,
} from './runtime.ts'
import { TRANSLATIONS } from './languages.ts'
import { en } from './en.ts'

export { getT, intlLocale }
export type { BasicTranslator, Draft, MessageKey, Messages, PluralKey, Vars }
export type Language = (typeof SUPPORTED_LANGUAGES)[number]

registerLanguages(TRANSLATIONS)

// DEV ONLY: `?pseudo` in the address shows every translated string in ⟦brackets⟧,
// so any text on screen WITHOUT them is still hard-coded — the quickest check
// that a screen is translatable before any translation exists. `import.meta.env.DEV`
// is a build-time constant, so none of this reaches a production bundle.
const PSEUDO = 'en-x-pseudo' as Language
const pseudo =
  import.meta.env.DEV && typeof location !== 'undefined' && new URLSearchParams(location.search).has('pseudo')
if (pseudo) {
  registerLanguages({
    [PSEUDO]: Object.fromEntries(
      Object.entries(en).map(([ns, keys]) => [ns, Object.fromEntries(Object.entries(keys).map(([k, v]) => [k, `⟦${v}⟧`]))]),
    ) as Messages,
  })
}
const shown = (language: Language): Language => (pseudo ? PSEUDO : language)

export interface Translator extends BasicTranslator {
  /**
   * A sentence with React nodes in it: `t.rich('app.tip_body', { button: <strong…/> })`.
   * Text around the nodes stays one string, so a translator can move the node
   * to wherever the sentence needs it.
   */
  rich(key: MessageKey, nodes: Record<string, ReactNode>, vars?: Vars): ReactNode
  lang: Language
}

export function makeTranslator(lang: Language): Translator {
  const t = makeBasicTranslator(lang) as Translator
  t.rich = (key, nodes, vars) => {
    const parts = fill(lookup(lang, key), vars).split(/(\{\w+\})/)
    return parts.map((part, i) => {
      const m = /^\{(\w+)\}$/.exec(part)
      return <Fragment key={i}>{m && m[1] in nodes ? nodes[m[1]] : part}</Fragment>
    })
  }
  return t
}

/** The translator for a component. Re-renders when the language changes. */
export function useT(): Translator {
  const { language } = useLanguage()
  return useMemo(() => makeTranslator(shown(language)), [language])
}

/**
 * Mount once, just inside <UniversalProvider>. Keeps `getT()` and `<html lang>`
 * on the suite language. Set during render, not in an effect, so the children
 * rendered in this same pass already see it.
 */
export function I18nRoot({ children }: { children: ReactNode }) {
  // `language` is the EFFECTIVE one: this app's override, else the global.
  const { language } = useLanguage()
  setActiveLanguage(shown(language))
  if (typeof document !== 'undefined' && document.documentElement.lang !== language) {
    document.documentElement.lang = language
  }
  return <>{children}</>
}
