export const CONTENT_SOURCES = {
  POEM_API: 'poemApi',
  LOCAL_RANDOM: 'localRandom',
}

export const LOCAL_CONTENT_TYPES = {
  AUTO: 'auto',
  ALL: 'all',
  CHAR: 'char',
  WORD: 'word',
  IDIOM: 'idiom',
  SHORT: 'short',
  SENTENCE: 'sentence',
  POEM: 'poem',
}

export const ALL_LOCAL_QUESTION_TYPES = [
  LOCAL_CONTENT_TYPES.CHAR,
  LOCAL_CONTENT_TYPES.WORD,
  LOCAL_CONTENT_TYPES.IDIOM,
  LOCAL_CONTENT_TYPES.SHORT,
  LOCAL_CONTENT_TYPES.SENTENCE,
  LOCAL_CONTENT_TYPES.POEM,
]

export const CONTENT_SOURCE_OPTIONS = [
  {
    value: CONTENT_SOURCES.POEM_API,
    label: '接口获取',
    description: '通过接口请求随机古诗词',
  },
  {
    value: CONTENT_SOURCES.LOCAL_RANDOM,
    label: '本地随机',
    description: '本地智能组题与词库随机生成',
  },
]

export const LOCAL_CONTENT_TYPE_OPTIONS = [
  { value: LOCAL_CONTENT_TYPES.AUTO, label: '按等级' },
  { value: LOCAL_CONTENT_TYPES.ALL, label: '全部随机' },
  { value: LOCAL_CONTENT_TYPES.CHAR, label: '单字组' },
  { value: LOCAL_CONTENT_TYPES.WORD, label: '词组串' },
  { value: LOCAL_CONTENT_TYPES.IDIOM, label: '成语' },
  { value: LOCAL_CONTENT_TYPES.SHORT, label: '短句' },
  { value: LOCAL_CONTENT_TYPES.SENTENCE, label: '长句' },
  { value: LOCAL_CONTENT_TYPES.POEM, label: '古诗' },
]

const VALID_SOURCES = new Set(Object.values(CONTENT_SOURCES))
const VALID_LOCAL_TYPES = new Set(Object.values(LOCAL_CONTENT_TYPES))
const dbTypeIndexCache = new WeakMap()

export function indexQuestionsByType(db) {
  if (!Array.isArray(db)) return new Map()
  let index = dbTypeIndexCache.get(db)
  if (!index) {
    index = new Map()
    for (const entry of db) {
      const list = index.get(entry.type)
      if (list) list.push(entry)
      else index.set(entry.type, [entry])
    }
    dbTypeIndexCache.set(db, index)
  }
  return index
}

export function normalizeContentSource(value) {
  return VALID_SOURCES.has(value) ? value : CONTENT_SOURCES.POEM_API
}

export function normalizeLocalContentType(value) {
  return VALID_LOCAL_TYPES.has(value) ? value : LOCAL_CONTENT_TYPES.AUTO
}

export function getContentSourceLabel(contentSource, localContentType = LOCAL_CONTENT_TYPES.AUTO) {
  const source = normalizeContentSource(contentSource)
  if (source === CONTENT_SOURCES.POEM_API) return '诗词接口'

  const localType = normalizeLocalContentType(localContentType)
  if (localType === LOCAL_CONTENT_TYPES.AUTO) return '本地随机'
  const option = LOCAL_CONTENT_TYPE_OPTIONS.find(item => item.value === localType)
  return option ? `本地 · ${option.label}` : '本地随机'
}

export function selectLocalPool(db, level, localContentType, levelThresholds) {
  const normalizedType = normalizeLocalContentType(localContentType)
  const byType = indexQuestionsByType(db)

  if (normalizedType === LOCAL_CONTENT_TYPES.AUTO) {
    const cfg = levelThresholds?.[level]
    const pool = cfg
      ? cfg.types.flatMap(type => byType.get(type) ?? [])
      : db
    return { pool: pool.length ? pool : db, effectiveLevel: level }
  }

  if (normalizedType === LOCAL_CONTENT_TYPES.ALL) {
    return { pool: db, effectiveLevel: Infinity }
  }

  const filtered = byType.get(normalizedType) ?? []
  return {
    pool: filtered.length ? filtered : db,
    effectiveLevel: Infinity,
  }
}
