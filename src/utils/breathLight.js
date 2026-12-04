function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

export function getBaseColor(acc) {
  if (acc < 50) return '#f43f5e'
  if (acc < 70) return '#f97316'
  if (acc < 85) return '#f59e0b'
  if (acc < 95) return '#10b981'
  return '#38bdf8'
}

export function hexToHsl(hex) {
  const r = parseInt(hex.slice(1, 3), 16) / 255
  const g = parseInt(hex.slice(3, 5), 16) / 255
  const b = parseInt(hex.slice(5, 7), 16) / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  let h = 0
  let s = 0
  const l = (max + min) / 2

  if (max !== min) {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break
      case g: h = ((b - r) / d + 2) / 6; break
      case b: h = ((r - g) / d + 4) / 6; break
    }
  }
  return [h * 360, s * 100, l * 100]
}

export function hslToHex(h, s, l) {
  const normH = ((h % 360) + 360) % 360
  const normS = clamp(s, 0, 100) / 100
  const normL = clamp(l, 0, 100) / 100
  const a = normS * Math.min(normL, 1 - normL)
  const f = n => {
    const k = (n + normH / 30) % 12
    return clamp(normL - a * Math.max(Math.min(k - 3, 9 - k, 1), -1), 0, 1)
  }
  const toHex = x => Math.round(x * 255).toString(16).padStart(2, '0')
  return `#${toHex(f(0))}${toHex(f(8))}${toHex(f(4))}`
}

export function getColorCount(speed) {
  if (speed < 5) return 1
  if (speed < 15) return 2
  if (speed < 30) return 3
  return 4
}

export function generateStops(baseHex, count) {
  if (count <= 1) return [baseHex, baseHex]
  const [h, s, l] = hexToHsl(baseHex)
  const stops = [baseHex]
  if (count === 2) {
    stops.push(hslToHex(h + 30, s + 20, Math.min(l + 15, 90)))
  } else if (count === 3) {
    stops.push(hslToHex(h + 40, s + 10, Math.min(l + 10, 92)))
    stops.push(hslToHex(h + 80, s + 20, Math.min(l + 5, 92)))
  } else {
    stops.push(hslToHex(h + 60, s + 10, Math.min(l + 5, 92)))
    stops.push(hslToHex(h + 120, s + 20, l))
    stops.push(hslToHex(h + 180, s + 10, Math.min(l + 5, 92)))
  }
  stops.push(baseHex)
  return stops
}

export function getSpinDuration(speed) {
  if (speed < 5) return '12s'
  if (speed < 15) return '6s'
  if (speed < 30) return '3s'
  if (speed < 45) return '1.5s'
  return '0.8s'
}

export function getBreatheDuration(speed) {
  if (speed < 5) return '4s'
  if (speed < 15) return '3s'
  if (speed < 30) return '2s'
  return '1.2s'
}
