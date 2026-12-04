import { getCandidateWeight, pickQuestion, weightedSample } from './questionPicker.js'
import {
  ALL_LOCAL_QUESTION_TYPES,
  LOCAL_CONTENT_TYPES,
  indexQuestionsByType,
  normalizeLocalContentType,
} from './contentSource.js'

const TYPE_WEIGHTS = {
  char: 1.0,
  word: 1.45,
  idiom: 1.25,
  short: 1.3,
  sentence: 1.15,
  poem: 1.2,
}

function chooseStratifiedType(types, history, random) {
  if (types.length <= 1) return types[0]

  const recentTypes = history.slice(-3).map(item => item?.type)
  const lastType = recentTypes[recentTypes.length - 1]

  return weightedSample(
    types,
    type => {
      let weight = TYPE_WEIGHTS[type] || 1
      if (type === lastType) weight *= 0.35
      else if (recentTypes.includes(type)) weight *= 0.65
      return weight
    },
    random,
  )
}

export function generateCharDrill(charPool, {
  level = Infinity,
  errorMap = {},
  history = [],
  practicedKeys = null,
  count = 6,
  random = Math.random,
} = {}) {
  const eligible = charPool.filter(item => item.level <= level)
  const sourcePool = eligible.length >= count ? eligible : charPool
  if (sourcePool.length === 0) return null

  const recentChars = new Set(
    history.slice(-3).flatMap(item => (item?.chars || []).map(c => c.char)),
  )

  const selected = []
  const usedChars = new Set()
  const usedKeysInDrill = new Set()
  const targetCount = Math.min(count, sourcePool.length)

  while (selected.length < targetCount) {
    const remaining = sourcePool.filter(item => !usedChars.has(item.content))
    if (remaining.length === 0) break

    const picked = weightedSample(
      remaining,
      item => {
        let weight = getCandidateWeight(item, errorMap, practicedKeys, recentChars)
        const keys = item.keys || []
        const hasNewKeyInDrill = keys.some(k => !usedKeysInDrill.has(k))
        if (hasNewKeyInDrill) weight *= 1.35
        return weight
      },
      random,
    )

    if (!picked) break
    selected.push(picked)
    usedChars.add(picked.content)
    for (const key of picked.keys || []) usedKeysInDrill.add(key)
  }

  const chars = selected.flatMap(item => item.chars)
  return {
    content: chars.map(c => c.char).join(''),
    type: 'char',
    typeLabel: '随机单字',
    sourceLabel: '本地智能组字',
    pinyin: chars.map(c => c.pinyin).join(' '),
    keys: chars.flatMap(c => c.keys),
    chars,
    level: Math.min(4, Math.max(1, Number.isFinite(level) ? level : 4)),
  }
}

export function generateWordDrill(wordPool, {
  errorMap = {},
  history = [],
  practicedKeys = null,
  wordCount = 3,
  random = Math.random,
} = {}) {
  if (!wordPool || wordPool.length === 0) return null

  const recentWords = new Set(
    history
      .slice(-8)
      .flatMap(item => item?.composedWords || [item?.content].filter(Boolean)),
  )
  const recentChars = new Set(
    history.slice(-2).flatMap(item => (item?.chars || []).map(c => c.char)),
  )

  const selected = []
  const usedWords = new Set()
  const usedChars = new Set()
  let totalChars = 0
  const maxChars = 7

  while (selected.length < wordCount && totalChars < maxChars) {
    const freshPool = wordPool.filter(item =>
      !usedWords.has(item.content) &&
      totalChars + item.chars.length <= maxChars &&
      !item.chars.some(c => usedChars.has(c.char)),
    )
    if (freshPool.length === 0) break

    const nonRecent = freshPool.filter(item => !recentWords.has(item.content))
    const candidates = nonRecent.length > 0 ? nonRecent : freshPool

    const picked = weightedSample(
      candidates,
      item => getCandidateWeight(item, errorMap, practicedKeys, recentChars),
      random,
    )
    if (!picked) break

    selected.push(picked)
    usedWords.add(picked.content)
    picked.chars.forEach(c => usedChars.add(c.char))
    totalChars += picked.chars.length

    if (totalChars >= 6) break
  }

  if (selected.length === 0) return null

  const chars = selected.flatMap(item => item.chars)
  const displayLine = selected.map(item => item.content).join('·')

  return {
    content: chars.map(c => c.char).join(''),
    type: 'word',
    typeLabel: '随机词组',
    sourceLabel: '本地智能组词',
    pinyin: chars.map(c => c.pinyin).join(' '),
    keys: chars.flatMap(c => c.keys),
    chars,
    displayLines: [displayLine],
    composedWords: selected.map(item => item.content),
    level: 2,
  }
}

export function generateLocalQuestion({
  db,
  level = 3,
  localContentType = LOCAL_CONTENT_TYPES.AUTO,
  levelThresholds,
  errorMap = {},
  history = [],
  practicedKeys = null,
  random = Math.random,
}) {
  const normalizedType = normalizeLocalContentType(localContentType)
  const byType = indexQuestionsByType(db)

  let chosenType = normalizedType
  let effectiveLevel = Infinity

  if (normalizedType === LOCAL_CONTENT_TYPES.AUTO) {
    const cfg = levelThresholds?.[level]
    const allowedTypes = (cfg?.types?.length ? cfg.types : ALL_LOCAL_QUESTION_TYPES)
      .filter(type => (byType.get(type)?.length ?? 0) > 0)
    chosenType = chooseStratifiedType(
      allowedTypes.length ? allowedTypes : ALL_LOCAL_QUESTION_TYPES,
      history,
      random,
    )
    effectiveLevel = level
  } else if (normalizedType === LOCAL_CONTENT_TYPES.ALL) {
    const availableTypes = ALL_LOCAL_QUESTION_TYPES.filter(type => (byType.get(type)?.length ?? 0) > 0)
    chosenType = chooseStratifiedType(availableTypes, history, random)
    effectiveLevel = Infinity
  }

  if (chosenType === LOCAL_CONTENT_TYPES.CHAR) {
    const charPool = byType.get(LOCAL_CONTENT_TYPES.CHAR) ?? []
    const count = normalizedType === LOCAL_CONTENT_TYPES.AUTO && level === 1 ? 5 : 6
    return generateCharDrill(charPool, {
      level: effectiveLevel,
      errorMap,
      history,
      practicedKeys,
      count,
      random,
    })
  }

  if (chosenType === LOCAL_CONTENT_TYPES.WORD) {
    const wordPool = byType.get(LOCAL_CONTENT_TYPES.WORD) ?? []
    return generateWordDrill(wordPool, {
      errorMap,
      history,
      practicedKeys,
      wordCount: 3,
      random,
    })
  }

  const typedPool = byType.get(chosenType) ?? []
  return pickQuestion(
    typedPool.length > 0 ? typedPool : db,
    errorMap,
    effectiveLevel,
    history,
    { practicedKeys, random },
  )
}
