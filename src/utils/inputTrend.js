// Bucket long sessions to keep the chart readable, retaining every error count.
export function buildInputTrend(samples, elapsed) {
  if (!samples?.length) return []
  const last = samples.at(-1)
  const duration = Math.max(elapsed, last.elapsed, 1000)
  const buckets = new Map()

  for (const sample of samples) {
    const bucket = Math.min(59, Math.floor((sample.elapsed / duration) * 60))
    const previous = buckets.get(bucket)
    buckets.set(bucket, {
      elapsed: sample.elapsed,
      speed: Math.round((sample.completedChars * 60000) / Math.max(sample.elapsed, 1000)),
      errors: (previous?.errors || 0) + (sample.correct ? 0 : 1),
    })
  }

  const points = [...buckets.values()]
  points.push({
    elapsed: duration,
    speed: Math.round((last.completedChars * 60000) / duration),
    errors: 0,
  })
  return points
}
