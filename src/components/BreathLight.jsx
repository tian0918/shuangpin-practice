import { useMemo } from 'react'
import {
  generateStops,
  getBaseColor,
  getBreatheDuration,
  getColorCount,
  getSpinDuration,
} from '../utils/breathLight'

export default function BreathLight({ accuracy, speed, isFlashing, theme, paused = false }) {
  const baseColor = getBaseColor(accuracy)
  const colorCount = getColorCount(speed)
  const stops = useMemo(() => generateStops(baseColor, colorCount), [baseColor, colorCount])
  const spinDur = getSpinDuration(speed)
  const breatheDur = getBreatheDuration(speed)
  const isLight = theme === 'light'

  const breatheMin = isLight ? 0.25 : 0.14
  const breatheMax = isLight ? 0.65 : 0.48
  const flashColor = accuracy < 50 ? '#f43f5e' : isLight ? '#fb7185' : '#fda4af'
  const gradient = `conic-gradient(from var(--angle), ${stops.join(', ')})`

  return (
    <div
      className="breath-border"
      aria-hidden="true"
      style={{
        background: gradient,
        animation: isFlashing || paused
          ? 'none'
          : `breath-spin ${spinDur} linear infinite, breath-pulse ${breatheDur} ease-in-out infinite`,
        opacity: isFlashing ? 1 : paused ? breatheMin : undefined,
        boxShadow: isFlashing ? `inset 0 0 40px ${flashColor}, 0 0 40px ${flashColor}` : undefined,
        '--breathe-min': breatheMin,
        '--breathe-max': breatheMax,
      }}
    />
  )
}
