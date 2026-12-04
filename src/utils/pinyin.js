const UMLAUT_CHARS = /[ǖǘǚǜü]/g
const COMBINING_DIACRITICS = /[\u0300-\u036f]/g

/**
 * Normalize any pinyin syllable (with or without tone marks, ü, u:, NFC/NFD)
 * into keyboard-friendly lowercase ASCII letters ('v' for 'ü').
 */
export function normalizePinyinSyllable(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFC')
    .replaceAll('u:', 'v')
    .replace(UMLAUT_CHARS, 'v')
    .normalize('NFD')
    .replaceAll('u\u0308', 'v')
    .replace(COMBINING_DIACRITICS, '')
    .replace(/[^a-z]/g, '')
}
