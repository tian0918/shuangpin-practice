const HAN_CHARACTER = /\p{Script=Han}/u
const layoutCache = new WeakMap()
const displayLinesCache = new WeakMap()

/**
 * Precomputes O(1) key-to-character and character-to-key-range mappings for a question.
 */
export function getQuestionLayout(question) {
  if (!question || !Array.isArray(question.chars)) {
    return { charRanges: [], keyToCharIndex: [], totalKeys: 0, totalChars: 0 }
  }

  let cached = layoutCache.get(question)
  if (cached) return cached

  const charRanges = []
  const keyToCharIndex = []
  let cursor = 0

  question.chars.forEach((charUnit, charIndex) => {
    const len = charUnit.keys?.length ?? 0
    const start = cursor
    const end = cursor + len - 1
    charRanges.push({ start, end })
    for (let i = 0; i < len; i++) {
      keyToCharIndex.push(charIndex)
    }
    cursor += len
  })

  cached = {
    charRanges,
    keyToCharIndex,
    totalKeys: question.keys?.length ?? cursor,
    totalChars: question.chars.length,
  }
  layoutCache.set(question, cached)
  return cached
}

export function getCharIndexForKey(question, keyIndex) {
  const { keyToCharIndex, totalChars } = getQuestionLayout(question)
  if (totalChars === 0) return 0
  if (keyIndex < 0) return 0
  if (keyIndex >= keyToCharIndex.length) return totalChars - 1
  return keyToCharIndex[keyIndex]
}

export function getPoemDisplayLines(question) {
  if (!question?.displayLines?.length) return null

  let cached = displayLinesCache.get(question)
  if (cached) return cached

  let charIndex = 0
  cached = question.displayLines.map(line => [...line].map(symbol => {
    if (HAN_CHARACTER.test(symbol)) {
      const unit = { type: 'char', char: question.chars[charIndex], charIndex }
      charIndex += 1
      return unit
    }
    return { type: 'punctuation', symbol }
  }))

  displayLinesCache.set(question, cached)
  return cached
}
