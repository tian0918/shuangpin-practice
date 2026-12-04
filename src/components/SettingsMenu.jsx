import { useEffect, useRef, useState } from 'react'
import { INPUT_MODES } from '../utils/inputMode'
import {
  CONTENT_SOURCES,
  CONTENT_SOURCE_OPTIONS,
  LOCAL_CONTENT_TYPE_OPTIONS,
} from '../utils/contentSource'

const INPUT_MODE_OPTIONS = [
  { value: INPUT_MODES.SHUANGPIN, label: '小鹤双拼', description: '每个音节使用两个按键' },
  { value: INPUT_MODES.FULL_PINYIN, label: '全拼', description: '输入完整的无声调拼音' },
]

const OPTIONS = [
  { key: 'breathLight', label: '呼吸灯', description: '显示屏幕边缘的练习反馈' },
  { key: 'showVirtualKeyboard', label: '虚拟键盘', description: '显示主界面下方的按键提示' },
  { key: 'showKeySequence', label: '按键序列', description: '在题目下方显示完整按键' },
]

export default function SettingsMenu({ settings, onChange }) {
  const [open, setOpen] = useState(false)
  const menuRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined

    const closeOnOutsideClick = event => {
      if (!menuRef.current?.contains(event.target)) setOpen(false)
    }
    const closeOnEscape = event => {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('pointerdown', closeOnOutsideClick)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [open])

  return (
    <div className="settings-menu" ref={menuRef}>
      <button
        type="button"
        className={`settings-trigger ${open ? 'active' : ''}`}
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen(value => !value)}
      >
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <line x1="4" y1="21" x2="4" y2="14" />
          <line x1="4" y1="10" x2="4" y2="3" />
          <line x1="12" y1="21" x2="12" y2="12" />
          <line x1="12" y1="8" x2="12" y2="3" />
          <line x1="20" y1="21" x2="20" y2="16" />
          <line x1="20" y1="12" x2="20" y2="3" />
          <line x1="1" y1="14" x2="7" y2="14" />
          <line x1="9" y1="8" x2="15" y2="8" />
          <line x1="17" y1="16" x2="23" y2="16" />
        </svg>
        <span>设置</span>
      </button>

      {open && (
        <div className="settings-popover" role="dialog" aria-label="练习设置">
          <div className="settings-popover-header">
            <strong>练习设置</strong>
            <span>自动保存</span>
          </div>
          <fieldset className="input-mode-setting">
            <legend>输入模式</legend>
            <div className="input-mode-options">
              {INPUT_MODE_OPTIONS.map(option => (
                <label
                  className={`input-mode-option ${settings.inputMode === option.value ? 'active' : ''}`}
                  key={option.value}
                >
                  <input
                    type="radio"
                    name="inputMode"
                    value={option.value}
                    checked={settings.inputMode === option.value}
                    onChange={event => onChange('inputMode', event.target.value)}
                  />
                  <strong>{option.label}</strong>
                  <small>{option.description}</small>
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="input-mode-setting content-source-setting">
            <legend>练习内容</legend>
            <div className="input-mode-options">
              {CONTENT_SOURCE_OPTIONS.map(option => (
                <label
                  className={`input-mode-option ${settings.contentSource === option.value ? 'active' : ''}`}
                  key={option.value}
                >
                  <input
                    type="radio"
                    name="contentSource"
                    value={option.value}
                    checked={settings.contentSource === option.value}
                    onChange={event => onChange('contentSource', event.target.value)}
                  />
                  <strong>{option.label}</strong>
                  <small>{option.description}</small>
                </label>
              ))}
            </div>
            {settings.contentSource === CONTENT_SOURCES.LOCAL_RANDOM && (
              <div className="local-type-section">
                <span className="local-type-label">本地题型</span>
                <div className="local-type-pills" role="radiogroup" aria-label="本地题型">
                  {LOCAL_CONTENT_TYPE_OPTIONS.map(option => (
                    <button
                      type="button"
                      key={option.value}
                      role="radio"
                      aria-checked={settings.localContentType === option.value}
                      className={`local-type-pill${settings.localContentType === option.value ? ' active' : ''}`}
                      onClick={() => onChange('localContentType', option.value)}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </fieldset>
          <div className="settings-options">
            {OPTIONS.map(option => (
              <label className="setting-option" key={option.key}>
                <span className="setting-copy">
                  <strong>{option.label}</strong>
                  <small>{option.description}</small>
                </span>
                <input
                  type="checkbox"
                  checked={settings[option.key]}
                  onChange={event => onChange(option.key, event.target.checked)}
                />
                <span className="setting-switch" aria-hidden="true" />
              </label>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
