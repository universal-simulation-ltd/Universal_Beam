import { MENU, type MenuTheme } from '@unisim/sdk'
import { useT } from '../../i18n'
import { TRANSLATIONS } from '../../i18n/languages'
import { makeBasicTranslator, registerLanguages, type MessageKey } from '../../i18n/runtime'
// Generated — `npm run credits` after any dependency change. Never edit it by
// hand: it is read off the installed tree, so a hand-kept list drifts from the
// lockfile the first time anyone upgrades anything, and a credits list naming a
// package we removed is worse than no list at all.
import credits from '../../generated/credits.json'
import { isFinished } from '../../lib/files'
import { useBeamStore } from '../../stores/beamStore'
import { useThemeStore } from '../../stores/themeStore'

registerLanguages(TRANSLATIONS)

// The per-app rows that slot into <UniversalAppsNavBar />'s `actions` prop —
// ROWS ONLY, no trigger and no panel of its own. The SDK renders them inside
// the merged profile pill, so the bar carries one dropdown on the right rather
// than an app menu on the left and an avatar on the right.
//
// Styling is inline rather than Tailwind to match the SDK dropdown's own rows
// (the same 8px/14px rhythm and 13px label the profile and language rows use) —
// these render inside SDK chrome, not ours.
//
// No Appearance rows (Light / Dark / Match my device) here: the colour scheme
// lives only in Tune this app, whose Colour scheme row is bound to this app's
// theme store (App.tsx passes `themeStore` to the navbar). Don't add them back
// — two controls for one setting, as Universal Compress found.

const TINT = { bg: '#fff7ed', fg: '#c2410c' }
const REST_COLOR = '#374151'
const LIGHT_FAINT = '#9ca3af'

// Light renders exactly as it always did; dark takes the SDK menu palette, so
// the rows read on the dark dropdown the bar opens when the app is dark.
const tintFor = (theme: MenuTheme) => (theme === 'dark' ? { bg: MENU.dark.accentBg, fg: MENU.dark.accentText } : TINT)
const restFor = (theme: MenuTheme) => (theme === 'dark' ? MENU.dark.body : REST_COLOR)
const faintFor = (theme: MenuTheme) => (theme === 'dark' ? MENU.dark.muted : LIGHT_FAINT)


// About this app: at the foot of Tune this app (the navbar's `about`, App.tsx).
// It was the only row of an Advanced section in this menu until SDK 0.308.0
// (James, 2026-12-16: the pill is the profile, the app's rows and Tune this
// app; Advanced and the knowledge base live in Tune).
// The words About writes its privacy sentence with, in every language the app
// has: the SDK prints the whole note in English if any piece is missing one.
const inEvery = (key: MessageKey) => ({
  en: makeBasicTranslator('en-gb')(key),
  ...Object.fromEntries(Object.keys(TRANSLATIONS).map((lang) => [lang, makeBasicTranslator(lang)(key)])),
})

export function aboutThisApp() {
  return {
    repo:    'https://github.com/universal-simulation-ltd/Universal_Beam',
    subject: 'Your files',
    plural:  true,
    except:  inEvery('menu.about_except') as { en: string },
    headline: inEvery('menu.about_headline') as { en: string },
    version: __APP_VERSION__,
    credits,
    noticesHref: 'https://github.com/universal-simulation-ltd/Universal_Beam/blob/main/THIRD-PARTY-NOTICES.md',
  }
}

export default function AppMenu() {
  const t = useT()
  const theme = useThemeStore((s) => s.effective)
  const newCode = useBeamStore((s) => s.newCode)
  const clearSession = useBeamStore((s) => s.clearSession)
  const count = useBeamStore((s) => s.messages.length + Object.values(s.transfers).filter(isFinished).length)

  return (
    <>
      <MenuLabel theme={theme}>{t('menu.session')}</MenuLabel>
      <MenuRow theme={theme} glyph="🔄" label={t('menu.new_code')} onClick={newCode} />
      <MenuRow theme={theme}
        glyph="🧹"
        label={count ? t('menu.clear_count', { count }) : t('menu.clear')}
        onClick={clearSession}
        disabled={count === 0}
      />
    </>
  )
}

function MenuLabel({ children, theme }: { children: string; theme: MenuTheme }) {
  return (
    <div
      style={{
        padding: '8px 14px 4px',
        fontSize: 11,
        fontWeight: 600,
        letterSpacing: '0.06em',
        textTransform: 'uppercase',
        color: faintFor(theme),
      }}
    >
      {children}
    </div>
  )
}

function MenuRow({
  theme,
  glyph,
  label,
  onClick,
  disabled = false,
}: {
  theme: MenuTheme
  glyph: string
  label: string
  onClick: () => void
  disabled?: boolean
}) {
  const tint = tintFor(theme)
  const rest = restFor(theme)
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      disabled={disabled}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        width: '100%',
        padding: '8px 14px',
        fontSize: 13,
        fontFamily: 'inherit',
        textAlign: 'left',
        border: 0,
        background: 'transparent',
        color: disabled ? faintFor(theme) : rest,
        cursor: disabled ? 'default' : 'pointer',
        opacity: disabled ? 0.6 : 1,
        transition: 'background 120ms, color 120ms',
      }}
      onMouseEnter={(e) => {
        if (disabled) return
        e.currentTarget.style.background = tint.bg
        e.currentTarget.style.color = tint.fg
      }}
      onMouseLeave={(e) => {
        if (disabled) return
        e.currentTarget.style.background = 'transparent'
        e.currentTarget.style.color = rest
      }}
    >
      <span aria-hidden>{glyph}</span>
      <span style={{ flex: 1, minWidth: 0, fontWeight: 500, lineHeight: 1.3 }}>{label}</span>
    </button>
  )
}
