import { useEffect, useCallback, useState } from 'react'
import useGameLogic from './hooks/useGameLogic'
import AppHeader from './components/AppHeader'
import BreathLight from './components/BreathLight'
import QuestionPanel from './components/QuestionPanel'
import StatsPanel from './components/StatsPanel'
import VirtualKeyboard from './components/VirtualKeyboard'
import ResultModal from './components/ResultModal'
import { INPUT_MODES } from './utils/inputMode'
import { getContentSourceLabel } from './utils/contentSource'
import {
  THEMES,
  loadInitialSettings,
  loadInitialTheme,
  normalizeSettings,
  saveSettings,
  saveTheme,
} from './utils/settings'
import './App.css'

const PRACTICE_KEY_PATTERN = /^[a-z;,'./[\] ]$/

function shouldIgnoreKeyEvent(event, finished) {
  if (event.repeat || finished) return true
  if (event.metaKey || event.ctrlKey || event.altKey) return true

  const target = event.target
  if (!(target instanceof Element)) return false

  if (target.closest('input, textarea, select, [contenteditable="true"], dialog, .settings-popover')) {
    return true
  }

  if (target.closest('button') && (event.key === ' ' || event.key === 'Enter')) {
    return true
  }

  return false
}

export default function App() {
  const [theme, setTheme] = useState(loadInitialTheme)
  const [settings, setSettings] = useState(loadInitialSettings)

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    saveTheme(theme)
  }, [theme])

  useEffect(() => {
    saveSettings(settings)
  }, [settings])

  const toggleTheme = useCallback(() => {
    setTheme(current => current === THEMES.DARK ? THEMES.LIGHT : THEMES.DARK)
  }, [])

  const updateSetting = useCallback((name, value) => {
    setSettings(current => normalizeSettings({ ...current, [name]: value }))
  }, [])

  const {
    question, keyIndex, correctCount, errorCount, completedQuestions, completedChars,
    accuracy, speed, elapsed, level, levelLabel,
    levelProgress, levelMax, lastFeedback, keyResults, isFlashing,
    handleKey, restart, finished, finish, dismissResult, errorRecords, inputSamples,
    sourceFallback,
  } = useGameLogic(settings.inputMode, settings.contentSource, settings.localContentType)

  const isFullPinyin = settings.inputMode === INPUT_MODES.FULL_PINYIN
  const title = isFullPinyin ? '全拼练习' : '小鹤双拼练习'
  const modeLabel = isFullPinyin ? '全拼模式' : '双拼模式'
  const contentSourceLabel = getContentSourceLabel(settings.contentSource, settings.localContentType)

  useEffect(() => {
    document.title = title
  }, [title])

  const onKeyDown = useCallback((event) => {
    if (shouldIgnoreKeyEvent(event, finished)) return
    const key = event.key.toLowerCase()
    if (key.length === 1 && PRACTICE_KEY_PATTERN.test(key)) {
      event.preventDefault()
      handleKey(key)
    }
  }, [handleKey, finished])

  useEffect(() => {
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onKeyDown])

  return (
    <div className="app">
      <AppHeader
        title={title}
        modeLabel={modeLabel}
        contentSourceLabel={contentSourceLabel}
        theme={theme}
        settings={settings}
        onToggleTheme={toggleTheme}
        onSettingChange={updateSetting}
      />

      {settings.breathLight && (
        <BreathLight
          accuracy={accuracy}
          speed={speed}
          isFlashing={isFlashing}
          theme={theme}
          paused={finished}
        />
      )}

      <main className="app-main" inert={finished || undefined}>
        <section className={`center-section${settings.showVirtualKeyboard ? '' : ' keyboard-hidden'}`}>
          <div className="top-area">
            <QuestionPanel
              question={question}
              keyIndex={keyIndex}
              keyResults={keyResults}
              showKeySequence={settings.showKeySequence}
              contentSource={settings.contentSource}
              sourceFallback={sourceFallback}
            />
            <StatsPanel
              correctCount={correctCount}
              errorCount={errorCount}
              completedQuestions={completedQuestions}
              completedChars={completedChars}
              accuracy={accuracy}
              speed={speed}
              elapsed={elapsed}
              level={level}
              levelLabel={levelLabel}
              levelProgress={levelProgress}
              levelMax={levelMax}
              onRestart={restart}
              onFinish={finish}
            />
          </div>

          {settings.showVirtualKeyboard && (
            <VirtualKeyboard
              inputMode={settings.inputMode}
              question={question}
              keyIndex={keyIndex}
              lastFeedback={lastFeedback}
              onKeyClick={handleKey}
            />
          )}
        </section>
      </main>

      {finished && (
        <ResultModal
          correctCount={correctCount}
          errorCount={errorCount}
          completedQuestions={completedQuestions}
          completedChars={completedChars}
          accuracy={accuracy}
          speed={speed}
          elapsed={elapsed}
          level={level}
          levelLabel={levelLabel}
          errorRecords={errorRecords}
          inputSamples={inputSamples}
          question={question}
          inputMode={settings.inputMode}
          contentSourceLabel={contentSourceLabel}
          onRestart={restart}
          onDismiss={dismissResult}
        />
      )}
    </div>
  )
}
