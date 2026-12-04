import { CONTENT_SOURCES } from '../utils/contentSource'
import { getPoemDisplayLines, getQuestionLayout } from '../utils/questionLayout'

const LETTER_KEY = /^[a-z]$/i

export default function QuestionPanel({
  question,
  keyIndex,
  keyResults = [],
  showKeySequence = true,
  contentSource = CONTENT_SOURCES.POEM_API,
  sourceFallback = false,
}) {
  if (!question) {
    return (
      <div className="question-panel question-loading" role="status">
        <span className="question-loading-dot" aria-hidden="true" />
        <span>
          {contentSource === CONTENT_SOURCES.LOCAL_RANDOM
            ? '正在生成本地题目…'
            : '正在加载随机诗词…'}
        </span>
      </div>
    )
  }

  const { charRanges, keyToCharIndex, totalKeys, totalChars } = getQuestionLayout(question)
  const isMulti = totalChars > 1
  const activeCharIndex = keyIndex < keyToCharIndex.length ? keyToCharIndex[keyIndex] : -1
  const poemDisplayLines = getPoemDisplayLines(question)

  const renderSyllable = (ch, ci, key = ci) => {
    const range = charRanges[ci]
    const isActive = keyIndex >= range.start && keyIndex <= range.end
    const isDone = keyIndex > range.end
    let cls = 'syllable-unit'
    if (isDone) cls += ' done'
    if (isActive) cls += ' active'
    return (
      <span key={key} className={cls}>
        <span className="pinyin-unit">{ch.pinyin}</span>
        <span className="char-unit">{ch.char}</span>
      </span>
    )
  }

  const progressPct = Math.min(100, Math.round((keyIndex / (totalKeys || 1)) * 100))

  return (
    <div className="question-panel">
      <div className="question-progress-track" aria-hidden="true">
        <div className="question-progress-fill" style={{ width: `${progressPct}%` }} />
      </div>

      <div className="question-header">
        <span className="type-badge">{question.typeLabel}</span>
        {sourceFallback && (
          <span className="source-fallback-badge" title="诗词接口请求失败，已自动使用本地题库">
            离线降级
          </span>
        )}
        {question.sourceLabel && (
          <span className="question-source" title={question.sourceLabel}>
            {question.sourceLabel}
            {question.lineCount > 1 && ` · ${question.lineIndex + 1}/${question.lineCount}`}
          </span>
        )}
        <span className="question-progress">
          第 {activeCharIndex < 0 ? totalChars : activeCharIndex + 1} / {totalChars} 字
        </span>
      </div>

      <div className="question-main">
        {isMulti ? (
          poemDisplayLines ? (
            <div className="poem-lines">
              {poemDisplayLines.map((line, lineIndex) => (
                <div className="syllables-row poem-line" key={lineIndex}>
                  {line.map((unit, unitIndex) => unit.type === 'char'
                    ? renderSyllable(unit.char, unit.charIndex, `${lineIndex}-${unitIndex}`)
                    : (
                      <span className="poem-punctuation" key={`${lineIndex}-${unitIndex}`}>
                        {unit.symbol}
                      </span>
                    ))}
                </div>
              ))}
            </div>
          ) : (
            <div className="syllables-row">
              {question.chars.map((ch, ci) => renderSyllable(ch, ci))}
            </div>
          )
        ) : (
          <>
            <div className="pinyin-display">{question.pinyin}</div>
            <div className="char-display">{question.content}</div>
          </>
        )}
      </div>

      {showKeySequence && (
        <div className="key-sequence">
          <span className="key-sequence-label">按键序列</span>
          <div className="keys-row">
            {question.keys.map((k, i) => {
              let cls = 'key-chip'
              if (keyResults[i] === 'wrong') cls += ' wrong'
              else if (i < keyIndex) cls += ' done'
              else if (i === keyIndex) cls += ' active'

              const ci = keyToCharIndex[i] ?? 0
              if (ci > 0 && charRanges[ci]?.start === i) {
                cls += ' char-group-start'
              }

              return (
                <span key={i} className={cls}>
                  <span className="key-chip-uppercase">{k.toUpperCase()}</span>
                  {LETTER_KEY.test(k) && (
                    <span className="key-chip-lowercase">{k.toLowerCase()}</span>
                  )}
                </span>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
