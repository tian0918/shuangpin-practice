import { normalizePinyinSyllable } from './pinyin.js'

export const INPUT_MODES = {
  SHUANGPIN: 'shuangpin',
  FULL_PINYIN: 'fullPinyin',
}

const VALID_INPUT_MODES = new Set(Object.values(INPUT_MODES))

export function normalizeInputMode(value) {
  return VALID_INPUT_MODES.has(value) ? value : INPUT_MODES.SHUANGPIN
}

export const normalizeFullPinyin = normalizePinyinSyllable

export function applyInputMode(question, inputMode) {
  if (!question || normalizeInputMode(inputMode) === INPUT_MODES.SHUANGPIN) {
    return question
  }

  const chars = question.chars.map(char => {
    const fullPinyin = normalizeFullPinyin(char.inputPinyin || char.pinyin)
    return {
      ...char,
      inputPinyin: fullPinyin,
      keys: [...fullPinyin],
    }
  })

  return {
    ...question,
    pinyin: chars.map(char => char.pinyin).join(' '),
    keys: chars.flatMap(char => char.keys),
    chars,
  }
}
