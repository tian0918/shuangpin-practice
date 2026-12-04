import SettingsMenu from './SettingsMenu'
import { THEMES } from '../utils/settings'

function blurOnPointerClick(event) {
  if (event.detail > 0) event.currentTarget.blur()
}

export default function AppHeader({
  title,
  modeLabel,
  contentSourceLabel,
  theme,
  settings,
  onToggleTheme,
  onSettingChange,
}) {
  const isDark = theme === THEMES.DARK

  return (
    <header className="app-header">
      <div className="app-brand">
        <span className="app-brand-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2" y="5" width="20" height="14" rx="3" />
            <path d="M6 9h.01M10 9h.01M14 9h.01M18 9h.01M8 13h.01M12 13h.01M16 13h.01M7 16h10" />
          </svg>
        </span>
        <h1 className="app-title">{title}</h1>
        <span className="app-subtitle">{modeLabel}</span>
        {contentSourceLabel && (
          <span className="app-source-badge" title={`当前题源：${contentSourceLabel}（可在设置中切换）`}>
            {contentSourceLabel}
          </span>
        )}
      </div>
      <div className="header-right">
        <button
          type="button"
          className="theme-toggle"
          onClick={event => {
            onToggleTheme()
            blurOnPointerClick(event)
          }}
          aria-label={isDark ? '切换到浅色模式' : '切换到深色模式'}
        >
          {isDark ? (
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
            </svg>
          )}
          <span>{isDark ? '浅色' : '深色'}</span>
        </button>
        <SettingsMenu settings={settings} onChange={onSettingChange} />
      </div>
    </header>
  )
}
