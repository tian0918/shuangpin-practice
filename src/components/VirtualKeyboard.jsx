import { useMemo } from 'react'
import { KEYBOARD_ROWS } from '../data/xiaoheMapping'
import { INPUT_MODES } from '../utils/inputMode'
import FingeringGuide from './FingeringGuide'

const LETTER_KEY = /^[a-z]$/

export default function VirtualKeyboard({
  inputMode = INPUT_MODES.SHUANGPIN,
  question,
  keyIndex,
  lastFeedback,
  onKeyClick,
}) {
  const isFullPinyin = inputMode === INPUT_MODES.FULL_PINYIN
  const expectedKey = question?.keys?.[keyIndex]?.toLowerCase()
  const isExpectedKeyLetter = LETTER_KEY.test(expectedKey || '')

  const usedKeys = useMemo(
    () => new Set(question ? question.keys.slice(0, keyIndex) : []),
    [question, keyIndex],
  )

  const getKeyClass = (k) => {
    let cls = 'vk-key'
    if (k.disabled) cls += ' disabled'
    if (k.punct) cls += ' vk-punct'
    if (k.wide) cls += ' vk-wide'
    if (k.key === 'f' || k.key === 'j') cls += ' vk-home-key'

    if (lastFeedback) {
      if (lastFeedback.status === 'correct' && k.key === lastFeedback.key.toLowerCase()) {
        cls += ' feedback-correct'
      }
      if (lastFeedback.status === 'wrong' && k.key === lastFeedback.pressed?.toLowerCase()) {
        cls += ' feedback-wrong'
      }
    }

    if (expectedKey && k.key === expectedKey) {
      cls += ' target'
    } else if (usedKeys.has(k.key)) {
      cls += ' used'
    }

    return cls
  }

  const handleClick = (event, k) => {
    if (k.disabled) return
    onKeyClick(k.key)
    if (event.detail > 0) event.currentTarget.blur()
  }

  return (
    <div className="virtual-keyboard">
      <div className="keyboard-header">
        <div className="keyboard-header-info">
          <span className="keyboard-title">{isFullPinyin ? '全拼键盘' : '小鹤键位'}</span>
          <span className="keyboard-hint">
            {isFullPinyin ? '按完整拼音顺序输入' : '键帽下方为韵母'}
          </span>
        </div>
        <span className="keyboard-target-label">
          目标键 <strong>
            <span>{expectedKey === ' ' ? '空格' : (expectedKey?.toUpperCase() || '—')}</span>
            {isExpectedKeyLetter && (
              <span className="keyboard-target-lowercase">{expectedKey}</span>
            )}
          </strong>
        </span>
      </div>
      <FingeringGuide
        activeKey={expectedKey}
        animationKey={`${question?.content || 'loading'}-${keyIndex}`}
      />
      <div className="keyboard-scroll">
        <div className="keyboard-layout">
          {KEYBOARD_ROWS.map((row, ri) => (
            <div className={`vk-row ${ri === 3 ? 'vk-row-space' : ''}`} key={ri}>
              {row.map((k) => {
                const isLetter = LETTER_KEY.test(k.key)
                return (
                  <button
                    type="button"
                    aria-label={isLetter
                      ? `按键 ${k.labelTop}，小写 ${k.key}`
                      : `按键 ${k.labelTop}`}
                    key={k.key}
                    className={getKeyClass(k)}
                    onClick={event => handleClick(event, k)}
                  >
                    <span className="vk-key-top">
                      <span>{k.labelTop}</span>
                      {isLetter && (
                        <span className="vk-key-lowercase">{k.key}</span>
                      )}
                    </span>
                    {!isFullPinyin && k.labelBottom && !k.wide && (
                      <span className="vk-key-bottom">{k.labelBottom}</span>
                    )}
                  </button>
                )
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
