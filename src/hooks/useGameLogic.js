import { useState, useCallback, useRef, useEffect } from 'react'
import { PINYIN_DB, LEVEL_THRESHOLDS } from '../data/pinyinDb'
import { INPUT_MODES, applyInputMode, normalizeInputMode } from '../utils/inputMode'
import {
  CONTENT_SOURCES,
  LOCAL_CONTENT_TYPES,
  normalizeContentSource,
  normalizeLocalContentType,
} from '../utils/contentSource'
import { generateLocalQuestion } from '../utils/localGenerator'
import { fetchRandomPoemQuestions } from '../services/poemApi'
import {
  DEFAULT_LEVEL,
  LEVEL_LABELS,
  calculateAccuracy,
  calculateSpeed,
  createSessionState,
  processKeystroke,
} from '../utils/gameSession'

const POEM_RETRY_COOLDOWN_MS = 30000
const NEXT_QUESTION_DELAY_MS = 200
const ERROR_FLASH_DURATION_MS = 300

export default function useGameLogic(
  inputMode = INPUT_MODES.SHUANGPIN,
  contentSource = CONTENT_SOURCES.POEM_API,
  localContentType = LOCAL_CONTENT_TYPES.AUTO,
) {
  const normalizedMode = normalizeInputMode(inputMode)
  const normalizedSource = normalizeContentSource(contentSource)
  const normalizedLocalType = normalizeLocalContentType(localContentType)

  const sessionRef = useRef(null)
  if (!sessionRef.current) {
    sessionRef.current = createSessionState(DEFAULT_LEVEL)
  }

  const [sessionView, setSessionView] = useState(() => sessionRef.current)
  const [question, setQuestion] = useState(null)
  const [elapsed, setElapsed] = useState(0)
  const [isFlashing, setIsFlashing] = useState(false)
  const [finished, setFinished] = useState(false)
  const [inputSamples, setInputSamples] = useState([])
  const [sourceFallback, setSourceFallback] = useState(false)

  const questionRef = useRef(null)
  const finishedRef = useRef(false)
  const sessionEpochRef = useRef(0)
  const startTimeRef = useRef(null)
  const timerRef = useRef(null)
  const nextQuestionTimerRef = useRef(null)
  const flashTimerRef = useRef(null)
  const poemQueueRef = useRef([])
  const isLoadingQuestionRef = useRef(false)
  const prefetchPromiseRef = useRef(null)
  const poemRetryAtRef = useRef(0)
  const fetchAbortRef = useRef(null)

  const configRef = useRef({
    inputMode: normalizedMode,
    contentSource: normalizedSource,
    localContentType: normalizedLocalType,
  })
  configRef.current = {
    inputMode: normalizedMode,
    contentSource: normalizedSource,
    localContentType: normalizedLocalType,
  }

  const clearAllTimers = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
    clearTimeout(nextQuestionTimerRef.current)
    nextQuestionTimerRef.current = null
    clearTimeout(flashTimerRef.current)
    flashTimerRef.current = null
  }, [])

  const abortPendingFetch = useCallback(() => {
    fetchAbortRef.current?.abort()
    fetchAbortRef.current = null
    prefetchPromiseRef.current = null
  }, [])

  useEffect(() => () => {
    clearAllTimers()
    abortPendingFetch()
  }, [clearAllTimers, abortPendingFetch])

  const pickLocalQuestion = useCallback(() => {
    const { contentSource: source, localContentType: localType } = configRef.current
    const effectiveType = source === CONTENT_SOURCES.LOCAL_RANDOM
      ? localType
      : LOCAL_CONTENT_TYPES.AUTO
    const s = sessionRef.current
    return generateLocalQuestion({
      db: PINYIN_DB,
      level: s.level,
      localContentType: effectiveType,
      levelThresholds: LEVEL_THRESHOLDS,
      errorMap: s.errorMap,
      history: s.history,
      practicedKeys: s.practicedKeys,
    })
  }, [])

  const fetchPoemBatch = useCallback(async (epoch) => {
    if (prefetchPromiseRef.current) return prefetchPromiseRef.current
    if (Date.now() < poemRetryAtRef.current) return null

    const controller = new AbortController()
    fetchAbortRef.current = controller

    const promise = (async () => {
      try {
        const fetched = await fetchRandomPoemQuestions({ signal: controller.signal })
        if (epoch !== sessionEpochRef.current || finishedRef.current) return null
        poemQueueRef.current.push(...fetched)
        poemRetryAtRef.current = 0
        return fetched
      } catch (error) {
        if (controller.signal.aborted || epoch !== sessionEpochRef.current || finishedRef.current) {
          return null
        }
        console.warn('随机诗词加载失败，暂时使用本地题库。', error)
        poemRetryAtRef.current = Date.now() + POEM_RETRY_COOLDOWN_MS
        return null
      } finally {
        if (prefetchPromiseRef.current === promise) {
          prefetchPromiseRef.current = null
        }
      }
    })()

    prefetchPromiseRef.current = promise
    return promise
  }, [])

  const nextQuestion = useCallback(async () => {
    if (isLoadingQuestionRef.current || finishedRef.current) return
    const epoch = sessionEpochRef.current
    isLoadingQuestionRef.current = true

    try {
      let picked = null
      let fellBackToLocal = false

      if (configRef.current.contentSource === CONTENT_SOURCES.POEM_API) {
        if (poemQueueRef.current.length === 0) {
          await fetchPoemBatch(epoch)
        }
        if (epoch !== sessionEpochRef.current || finishedRef.current) return

        picked = poemQueueRef.current.shift() || null
        if (!picked) {
          fellBackToLocal = true
          picked = pickLocalQuestion()
        } else if (poemQueueRef.current.length <= 1) {
          // Prefetch next poem in the background so transitions stay seamless.
          void fetchPoemBatch(epoch)
        }
      } else {
        picked = pickLocalQuestion()
      }

      if (epoch !== sessionEpochRef.current || finishedRef.current) return
      const activeQuestion = applyInputMode(picked, configRef.current.inputMode)
      questionRef.current = activeQuestion

      const resetQuestionProgress = {
        ...sessionRef.current,
        keyIndex: 0,
        charIndex: 0,
        lastFeedback: null,
        keyResults: [],
      }
      sessionRef.current = resetQuestionProgress
      setSessionView(resetQuestionProgress)
      setSourceFallback(fellBackToLocal)
      setQuestion(activeQuestion)
    } finally {
      if (epoch === sessionEpochRef.current) {
        isLoadingQuestionRef.current = false
      }
    }
  }, [fetchPoemBatch, pickLocalQuestion])

  const startTimer = useCallback(() => {
    if (timerRef.current || startTimeRef.current !== null) return
    const now = Date.now()
    startTimeRef.current = now
    setElapsed(0)
    timerRef.current = setInterval(() => {
      setElapsed(Date.now() - startTimeRef.current)
    }, 1000)
  }, [])

  const resetSession = useCallback(({ nextLevel } = {}) => {
    sessionEpochRef.current += 1
    isLoadingQuestionRef.current = false
    finishedRef.current = false
    clearAllTimers()
    abortPendingFetch()

    startTimeRef.current = null
    questionRef.current = null
    poemQueueRef.current = []
    poemRetryAtRef.current = 0

    const targetLevel = nextLevel ?? sessionRef.current.level
    const fresh = createSessionState(targetLevel)
    sessionRef.current = fresh
    setSessionView(fresh)
    setInputSamples([])
    setIsFlashing(false)
    setFinished(false)
    setSourceFallback(false)
    setQuestion(null)
    setElapsed(0)
  }, [clearAllTimers, abortPendingFetch])

  // Automatically reset session when practice configuration changes, preserving mastery level.
  const prevConfigRef = useRef({
    inputMode: normalizedMode,
    contentSource: normalizedSource,
    localContentType: normalizedLocalType,
  })
  useEffect(() => {
    const prev = prevConfigRef.current
    if (
      prev.inputMode === normalizedMode &&
      prev.contentSource === normalizedSource &&
      prev.localContentType === normalizedLocalType
    ) {
      return
    }
    prevConfigRef.current = {
      inputMode: normalizedMode,
      contentSource: normalizedSource,
      localContentType: normalizedLocalType,
    }
    resetSession()
  }, [normalizedMode, normalizedSource, normalizedLocalType, resetSession])

  useEffect(() => {
    if (!question && !finished) {
      nextQuestion()
    }
  }, [question, finished, nextQuestion])

  const handleKey = useCallback((key) => {
    const q = questionRef.current
    if (!q || finishedRef.current) return
    if (!q.keys[sessionRef.current.keyIndex]) return

    startTimer()
    const nowElapsed = Date.now() - startTimeRef.current
    const outcome = processKeystroke(sessionRef.current, q, key, nowElapsed, LEVEL_THRESHOLDS)
    if (!outcome) return

    sessionRef.current = outcome.session
    setSessionView(outcome.session)

    if (outcome.isWrong) {
      setIsFlashing(true)
      clearTimeout(flashTimerRef.current)
      flashTimerRef.current = setTimeout(() => {
        setIsFlashing(false)
        flashTimerRef.current = null
      }, ERROR_FLASH_DURATION_MS)
    }

    if (outcome.questionCompleted) {
      questionRef.current = null
      nextQuestionTimerRef.current = setTimeout(() => {
        nextQuestionTimerRef.current = null
        nextQuestion()
      }, NEXT_QUESTION_DELAY_MS)
    }
  }, [startTimer, nextQuestion])

  const finish = useCallback(() => {
    finishedRef.current = true
    clearAllTimers()
    abortPendingFetch()
    setIsFlashing(false)
    setInputSamples([...sessionRef.current.samples])
    if (sessionRef.current.lastPracticedQuestion) {
      setQuestion(sessionRef.current.lastPracticedQuestion)
    }
    setFinished(true)
    setElapsed(startTimeRef.current === null ? 0 : Date.now() - startTimeRef.current)
  }, [clearAllTimers, abortPendingFetch])

  const dismissResult = useCallback(() => {
    resetSession()
  }, [resetSession])

  const restart = useCallback(() => {
    resetSession({ nextLevel: DEFAULT_LEVEL })
  }, [resetSession])

  const {
    level,
    keyIndex,
    charIndex,
    correctCount,
    errorCount,
    completedQuestions,
    completedChars,
    levelQuestions,
    lastFeedback,
    keyResults,
    errorRecords,
  } = sessionView

  const totalKeystrokes = correctCount + errorCount
  const accuracy = calculateAccuracy(correctCount, errorCount)
  const speed = calculateSpeed(completedChars, elapsed)
  const levelConfig = LEVEL_THRESHOLDS[level]

  return {
    question,
    keyIndex,
    charIndex,
    correctCount,
    errorCount,
    totalKeystrokes,
    completedQuestions,
    completedChars,
    accuracy,
    speed,
    elapsed,
    level,
    levelLabel: LEVEL_LABELS[level] || LEVEL_LABELS[DEFAULT_LEVEL],
    levelProgress: levelQuestions,
    levelMax: levelConfig?.count ?? 30,
    lastFeedback,
    keyResults,
    isFlashing,
    handleKey,
    restart,
    finished,
    finish,
    dismissResult,
    errorRecords,
    inputSamples,
    sourceFallback,
  }
}
