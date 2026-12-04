import { INPUT_MODES, normalizeInputMode } from './inputMode.js'
import {
  CONTENT_SOURCES,
  LOCAL_CONTENT_TYPES,
  normalizeContentSource,
  normalizeLocalContentType,
} from './contentSource.js'

const THEME_STORAGE_KEY = 'shuangpin-theme'
const SETTINGS_STORAGE_KEY = 'shuangpin-settings'

export const THEMES = {
  DARK: 'dark',
  LIGHT: 'light',
}

export const DEFAULT_SETTINGS = {
  inputMode: INPUT_MODES.SHUANGPIN,
  contentSource: CONTENT_SOURCES.POEM_API,
  localContentType: LOCAL_CONTENT_TYPES.AUTO,
  breathLight: true,
  showVirtualKeyboard: true,
  showKeySequence: true,
}

export function normalizeTheme(value) {
  return value === THEMES.LIGHT ? THEMES.LIGHT : THEMES.DARK
}

export function normalizeSettings(raw) {
  const source = raw && typeof raw === 'object' ? raw : {}
  return {
    inputMode: normalizeInputMode(source.inputMode),
    contentSource: normalizeContentSource(source.contentSource),
    localContentType: normalizeLocalContentType(source.localContentType),
    breathLight: typeof source.breathLight === 'boolean'
      ? source.breathLight
      : DEFAULT_SETTINGS.breathLight,
    showVirtualKeyboard: typeof source.showVirtualKeyboard === 'boolean'
      ? source.showVirtualKeyboard
      : DEFAULT_SETTINGS.showVirtualKeyboard,
    showKeySequence: typeof source.showKeySequence === 'boolean'
      ? source.showKeySequence
      : DEFAULT_SETTINGS.showKeySequence,
  }
}

export function loadInitialTheme() {
  try {
    return normalizeTheme(localStorage.getItem(THEME_STORAGE_KEY))
  } catch {
    return THEMES.DARK
  }
}

export function saveTheme(theme) {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, normalizeTheme(theme))
  } catch {}
}

export function loadInitialSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY)
    return raw ? normalizeSettings(JSON.parse(raw)) : { ...DEFAULT_SETTINGS }
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(normalizeSettings(settings)))
  } catch {}
}
