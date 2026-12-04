import {
  DEFAULT_LEVEL,
  LEVEL_LABELS,
  LEVEL_THRESHOLDS,
  MAX_LEVEL,
  MIN_LEVEL,
} from '../data/pinyinDb.js'
import { getCharIndexForKey, getQuestionLayout } from './questionLayout.js'

const HISTORY_LIMIT = 32
const LEVEL_DOWN_MIN_KEYSTROKES = 30
const LEVEL_DOWN_ACCURACY_FLOOR = 30

export { DEFAULT_LEVEL, LEVEL_LABELS }

export function calculateAccuracy(correctCount, errorCount) {
  const total = correctCount + errorCount
  return total === 0 ? 100 : Math.round((correctCount / total) * 100)
}

export function calculateSpeed(completedChars, elapsedMs) {
  if (!elapsedMs || elapsedMs <= 0) return 0
  return Math.round((completedChars / (elapsedMs / 60000)) * 10) / 10
}

export function evaluateLevelUp(
  level,
  levelQuestions,
  correctCount,
  errorCount,
  thresholds = LEVEL_THRESHOLDS,
) {
  if (level >= MAX_LEVEL) return { level, levelQuestions }
  const cfg = thresholds?.[level]
  if (!cfg || levelQuestions < cfg.count) return { level, levelQuestions }

  const accuracy = calculateAccuracy(correctCount, errorCount)
  if (accuracy < cfg.accuracyReq * 100) return { level, levelQuestions }

  return {
    level: Math.min(level + 1, MAX_LEVEL),
    levelQuestions: 0,
  }
}

export function evaluateLevelDown(level, correctCount, errorCount) {
  if (level <= MIN_LEVEL) return { level, demoted: false }
  const total = correctCount + errorCount
  if (total < LEVEL_DOWN_MIN_KEYSTROKES) return { level, demoted: false }

  const accuracy = calculateAccuracy(correctCount, errorCount)
  if (accuracy >= LEVEL_DOWN_ACCURACY_FLOOR) return { level, demoted: false }

  return {
    level: Math.max(level - 1, MIN_LEVEL),
    demoted: true,
  }
}

export function createSessionState(level = DEFAULT_LEVEL) {
  return {
    level,
    keyIndex: 0,
    charIndex: 0,
    correctCount: 0,
    errorCount: 0,
    completedQuestions: 0,
    completedChars: 0,
    levelQuestions: 0,
    lastFeedback: null,
    keyResults: [],
    errorRecords: [],
    errorMap: {},
    practicedKeys: new Set(),
    history: [],
    samples: [],
    lastPracticedQuestion: null,
  }
}

/**
 * Pure keystroke transition for the active question.
 */
export function processKeystroke(
  session,
  question,
  key,
  elapsedMs,
  thresholds = LEVEL_THRESHOLDS,
) {
  if (!question) return null

  const currentKeyIndex = session.keyIndex
  const expectedKey = question.keys?.[currentKeyIndex]
  if (!expectedKey) return null

  const { charRanges, totalKeys } = getQuestionLayout(question)
  const currentCharIndex = getCharIndexForKey(question, currentKeyIndex)
  const isCorrect = key === expectedKey

  let {
    level,
    correctCount,
    errorCount,
    completedQuestions,
    completedChars,
    levelQuestions,
    errorRecords,
    history,
  } = session

  let feedback
  if (isCorrect) {
    correctCount += 1
    session.practicedKeys.add(expectedKey)
    feedback = { status: 'correct', key, keyIndex: currentKeyIndex }
  } else {
    errorCount += 1
    session.errorMap[question.pinyin] = (session.errorMap[question.pinyin] || 0) + 1
    session.errorMap[question.content] = (session.errorMap[question.content] || 0) + 1
    session.errorMap[`key:${expectedKey}`] = (session.errorMap[`key:${expectedKey}`] || 0) + 1

    const errorChar = question.chars[currentCharIndex]
    if (errorChar?.char) {
      session.errorMap[`char:${errorChar.char}`] = (session.errorMap[`char:${errorChar.char}`] || 0) + 1
    }

    const charStart = charRanges[currentCharIndex]?.start ?? 0
    const record = {
      content: question.content,
      type: question.type,
      typeLabel: question.typeLabel,
      char: errorChar?.char ?? '',
      pinyin: errorChar?.pinyin ?? '',
      charIndex: currentCharIndex,
      charKeyIndex: currentKeyIndex - charStart,
      expectedKeys: question.keys,
      keyIndex: currentKeyIndex,
      expectedKey,
      pressedKey: key,
    }
    errorRecords = [...errorRecords, record]
    feedback = { status: 'wrong', key: expectedKey, pressed: key, keyIndex: currentKeyIndex }

    const downResult = evaluateLevelDown(level, correctCount, errorCount)
    if (downResult.demoted) {
      level = downResult.level
      levelQuestions = 0
    }
  }

  const keyResults = [...session.keyResults]
  keyResults[currentKeyIndex] = isCorrect ? 'correct' : 'wrong'

  if (currentKeyIndex === charRanges[currentCharIndex]?.end) {
    completedChars += 1
  }

  session.samples.push({
    elapsed: elapsedMs,
    correct: isCorrect,
    completedChars,
  })

  const nextKeyIndex = currentKeyIndex + 1
  const nextCharIndex = getCharIndexForKey(question, nextKeyIndex)
  const questionCompleted = nextKeyIndex === totalKeys

  if (questionCompleted) {
    completedQuestions += 1
    levelQuestions += 1
    history = [...history.slice(-(HISTORY_LIMIT - 1)), question]
    const upResult = evaluateLevelUp(level, levelQuestions, correctCount, errorCount, thresholds)
    level = upResult.level
    levelQuestions = upResult.levelQuestions
  }

  const nextSession = {
    ...session,
    level,
    keyIndex: nextKeyIndex,
    charIndex: nextCharIndex,
    correctCount,
    errorCount,
    completedQuestions,
    completedChars,
    levelQuestions,
    lastFeedback: feedback,
    keyResults,
    errorRecords,
    history,
    lastPracticedQuestion: question,
  }

  return {
    session: nextSession,
    feedback,
    isWrong: !isCorrect,
    questionCompleted,
  }
}
