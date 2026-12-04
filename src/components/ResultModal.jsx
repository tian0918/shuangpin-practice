import { useEffect, useMemo, useRef } from 'react'
import { INPUT_MODES } from '../utils/inputMode'
import { buildInputTrend } from '../utils/inputTrend'

function formatDisplayKey(key) {
  return key === ' ' ? '空格' : String(key ?? '').toUpperCase()
}

function SpeedChart({ samples, elapsed }) {
  const points = useMemo(() => buildInputTrend(samples, elapsed), [samples, elapsed])
  const maxSpeed = Math.max(10, ...points.map(point => point.speed))
  const lastPoint = points[points.length - 1]
  const duration = Math.max(1000, elapsed, lastPoint?.elapsed ?? 0)
  const x = time => 40 + (time / duration) * 600
  const y = speed => 150 - (speed / maxSpeed) * 120
  const line = points.map(point => `${x(point.elapsed)},${y(point.speed)}`).join(' ')

  return (
    <section className="result-card result-chart">
      <div className="result-card-heading">
        <h3>输入速度趋势</h3>
        <span>字/分 · 红色 × 为错键</span>
      </div>
      {points.length ? (
        <svg viewBox="0 0 660 190" role="img" aria-label={`本局速度趋势，最高采样速度 ${maxSpeed} 字每分钟，红色叉号标记输错时段`}>
          <defs>
            <linearGradient id="speedAreaGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.28" />
              <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.01" />
            </linearGradient>
          </defs>
          {[0, 0.5, 1].map(ratio => (
            <g key={ratio}>
              <line x1="40" x2="640" y1={y(maxSpeed * ratio)} y2={y(maxSpeed * ratio)} className="result-chart-grid" />
              <text x="30" y={y(maxSpeed * ratio) + 4} textAnchor="end">{Math.round(maxSpeed * ratio)}</text>
            </g>
          ))}
          <polygon points={`40,150 ${line} 640,150`} fill="url(#speedAreaGradient)" />
          <polyline points={line} fill="none" stroke="var(--accent)" strokeWidth="2.75" strokeLinejoin="round" strokeLinecap="round" />
          {lastPoint && (
            <circle cx={x(lastPoint.elapsed)} cy={y(lastPoint.speed)} r="4.5" fill="var(--bg-panel)" stroke="var(--accent)" strokeWidth="2.5" />
          )}
          {points.filter(point => point.errors).map((point, index) => (
            <path
              key={index}
              d={`M${x(point.elapsed) - 3.5},157 l7,7 m-7,0 l7,-7`}
              stroke="var(--error)"
              strokeWidth="2.4"
              strokeLinecap="round"
            >
              <title>{(point.elapsed / 1000).toFixed(1)} 秒附近：{point.errors} 次错键</title>
            </path>
          ))}
          <text x="40" y="184">0 秒</text>
          <text x="640" y="184" textAnchor="end">{(elapsed / 1000).toFixed(1)} 秒</text>
        </svg>
      ) : (
        <div className="result-chart-empty">本局尚未输入，暂无速度记录</div>
      )}
      <p className="result-note">曲线为从首个按键起计算的累计平均速度。</p>
    </section>
  )
}

export default function ResultModal({
  correctCount, errorCount, completedQuestions, completedChars, accuracy, speed,
  elapsed, level, levelLabel, errorRecords, inputSamples = [], question, inputMode,
  contentSourceLabel, onRestart, onDismiss,
}) {
  const dialogRef = useRef(null)

  useEffect(() => {
    const dialog = dialogRef.current
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    if (dialog && !dialog.open) {
      dialog.showModal()
    }
    return () => {
      if (dialog?.open) dialog.close()
      previous?.focus()
    }
  }, [])

  const total = correctCount + errorCount

  return (
    <dialog
      ref={dialogRef}
      className="result-dialog"
      aria-labelledby="result-title"
      onCancel={event => {
        event.preventDefault()
        onDismiss()
      }}
      onClick={event => {
        if (event.target === dialogRef.current) onDismiss()
      }}
    >
      <header className="result-header">
        <div>
          <p className="result-eyebrow">
            SESSION COMPLETE · {inputMode === INPUT_MODES.FULL_PINYIN ? '全拼练习' : '小鹤双拼'}
            {contentSourceLabel ? ` · ${contentSourceLabel}` : ''}
          </p>
          <h2 id="result-title">本局结算</h2>
        </div>
        <span className="result-level">{levelLabel} · Lv.{level}</span>
      </header>

      <div className="result-grid">
        <section className="result-card result-overview">
          <h3>平均速度 <small>字/分</small></h3>
          <strong className="result-number result-number-large">{speed}</strong>
          <h3>按键准确率</h3>
          <strong className="result-number">{total ? accuracy : '—'}{total > 0 && <small>%</small>}</strong>
          <div className="result-overview-bottom">
            <h3>错误按键</h3>
            <strong className="result-error-number">{errorCount}</strong>
          </div>
        </section>

        <section className="result-card result-correct">
          <h3>正确按键</h3>
          <strong className="result-number">{correctCount}</strong>
          <p className="result-note">共输入 {total} 次按键</p>
          <span className="result-watermark" aria-hidden="true">✓</span>
        </section>

        <section className="result-card result-passage">
          <h3>本局练习片段</h3>
          <p className="result-quote">{total ? question?.content || '本局练习已完成' : '从下一次按键，开始新的进步。'}</p>
          <p className="result-note">{total ? question?.sourceLabel || question?.typeLabel : '准备好后，再来一局'}</p>
          <div className="result-completion">
            <span>完成 <strong>{completedChars}</strong> 字</span>
            <span><strong>{completedQuestions}</strong> 题</span>
          </div>
        </section>

        <SpeedChart samples={inputSamples} elapsed={elapsed} />
        <section className="result-card result-time">
          <h3>本局用时</h3>
          <span className="result-watermark" aria-hidden="true">◷</span>
          <strong className="result-number">{(elapsed / 1000).toFixed(1)}<small>秒</small></strong>
          <p className="result-note">从首次输入开始计时</p>
        </section>
      </div>

      <details className="result-errors" open={errorRecords.length > 0}>
        <summary>错键明细 <span>{errorRecords.length} 次</span></summary>
        {errorRecords.length ? (
          <div className="result-error-table-wrap">
            <table className="result-error-table">
              <thead>
                <tr>
                  <th>字 / 拼音</th>
                  <th>所在题目</th>
                  <th>按键位置</th>
                  <th>应输入</th>
                  <th>实际输入</th>
                </tr>
              </thead>
              <tbody>
                {errorRecords.map((rec, index) => (
                  <tr key={index}>
                    <td><strong>{rec.char}</strong> <span>{rec.pinyin}</span></td>
                    <td>{rec.content}</td>
                    <td>
                      {rec.charKeyIndex !== undefined
                        ? `第 ${rec.charIndex + 1} 字 · 第 ${rec.charKeyIndex + 1} 键`
                        : `第 ${rec.keyIndex + 1} 键`}
                    </td>
                    <td><kbd className="result-kbd">{formatDisplayKey(rec.expectedKey)}</kbd></td>
                    <td><kbd className="result-kbd result-kbd-error">{formatDisplayKey(rec.pressedKey)}</kbd></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="result-note">{total ? '本局没有错键，继续保持。' : '本局没有输入记录。'}</p>
        )}
      </details>

      <footer className="result-actions">
        <button type="button" className="modal-btn modal-btn-secondary" onClick={onDismiss}>返回练习</button>
        <button type="button" className="modal-btn" onClick={onRestart} autoFocus>再来一局 →</button>
      </footer>
    </dialog>
  )
}
