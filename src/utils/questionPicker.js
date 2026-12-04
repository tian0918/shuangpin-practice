function getQuestionId(question) {
  return question?.content || question?.pinyin || ''
}

export function getCandidateWeight(question, errorMap = {}, practicedKeys = null, recentCharSet = null) {
  let weight = 1

  const exactError = (errorMap[question.content] || 0) + (errorMap[question.pinyin] || 0)
  weight += exactError * 3.5

  let charErrorBonus = 0
  let keyErrorBonus = 0
  let unseenKeyBonus = 0
  let overlapCount = 0

  const chars = question.chars || []
  for (const unit of chars) {
    charErrorBonus += (errorMap[`char:${unit.char}`] || 0) * 2
    if (recentCharSet?.has(unit.char)) overlapCount += 1
  }

  const uniqueKeys = new Set(question.keys || [])
  for (const key of uniqueKeys) {
    keyErrorBonus += (errorMap[`key:${key}`] || 0) * 1.2
    if (practicedKeys && !practicedKeys.has(key)) {
      unseenKeyBonus += 0.65
    }
  }

  weight += Math.min(charErrorBonus, 12) + Math.min(keyErrorBonus, 8) + Math.min(unseenKeyBonus, 4)

  if (chars.length > 0 && overlapCount > 0) {
    const overlapRatio = overlapCount / chars.length
    weight *= Math.max(0.35, 1 - overlapRatio * 0.55)
  }

  return Math.max(0.1, weight)
}

export function weightedSample(candidates, getWeight, random = Math.random) {
  if (candidates.length === 0) return null
  if (candidates.length === 1) return candidates[0]

  const weights = candidates.map(item => Math.max(0.01, getWeight(item)))
  const totalWeight = weights.reduce((sum, w) => sum + w, 0)
  let r = random() * totalWeight

  for (let i = 0; i < candidates.length; i++) {
    r -= weights[i]
    if (r <= 0) return candidates[i]
  }

  return candidates[candidates.length - 1]
}

export function pickQuestion(pool, errorMap = {}, level = Infinity, history = [], options = {}) {
  if (!pool || pool.length === 0) return null

  const { practicedKeys = null, random = Math.random } = options
  const eligible = pool.filter(q => q.level <= level)
  const workingPool = eligible.length > 0 ? eligible : pool

  const dedupWindow = Math.min(24, Math.max(1, Math.floor(workingPool.length * 0.6)))
  const recentIds = new Set(history.slice(-dedupWindow).map(getQuestionId))
  const candidates = workingPool.filter(q => !recentIds.has(getQuestionId(q)))
  const finalCandidates = candidates.length > 0 ? candidates : workingPool

  const recentCharSet = new Set(
    history.slice(-2).flatMap(item => (item.chars || []).map(c => c.char)),
  )

  return weightedSample(
    finalCandidates,
    q => getCandidateWeight(q, errorMap, practicedKeys, recentCharSet),
    random,
  )
}
