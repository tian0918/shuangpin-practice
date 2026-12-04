import { normalizePinyinSyllable } from '../utils/pinyin.js'

export const INITIAL_MAP = {
  b: 'b', p: 'p', m: 'm', f: 'f',
  d: 'd', t: 't', n: 'n', l: 'l',
  g: 'g', k: 'k', h: 'h', j: 'j', q: 'q', x: 'x',
  r: 'r', z: 'z', c: 'c', s: 's', y: 'y', w: 'w',
  zh: 'v', ch: 'i', sh: 'u',
}

export const FINAL_MAP = {
  a: 'a', o: 'o', uo: 'o', e: 'e', i: 'i', u: 'u',
  iu: 'q', ei: 'w', uan: 'r',
  ue: 't', ve: 't',
  un: 'y', vn: 'y',
  ie: 'p',
  ong: 's', iong: 's',
  ai: 'd', en: 'f', eng: 'g', ang: 'h', an: 'j',
  ing: 'k', uai: 'k',
  iang: 'l', uang: 'l',
  ou: 'z', ia: 'x', ua: 'x', ao: 'c',
  ui: 'v', v: 'v',
  in: 'b', iao: 'n', ian: 'm',
}

const INITIALS = [
  'zh', 'ch', 'sh',
  'b', 'p', 'm', 'f',
  'd', 't', 'n', 'l',
  'g', 'k', 'h', 'j', 'q', 'x',
  'r', 'z', 'c', 's', 'y', 'w',
]

const ZERO_INITIAL_SINGLES = new Set(['a', 'o', 'e'])
const ZERO_INITIAL_PAIRS = new Set(['ai', 'an', 'ao', 'ei', 'en', 'er', 'ou'])
const ZERO_INITIAL_TRIPLES = new Set(['ang', 'eng'])
const VOWELS = 'aeiouv'

export function parsePinyin(rawPinyin) {
  const pinyin = normalizePinyinSyllable(rawPinyin)
  if (!pinyin) return { initial: '', final: '' }

  if (
    ZERO_INITIAL_SINGLES.has(pinyin) ||
    ZERO_INITIAL_PAIRS.has(pinyin) ||
    ZERO_INITIAL_TRIPLES.has(pinyin)
  ) {
    return { initial: '', final: pinyin }
  }

  for (const init of INITIALS) {
    if (pinyin.startsWith(init)) {
      const rest = pinyin.slice(init.length)
      if (rest.length > 0 && VOWELS.includes(rest[0])) {
        return { initial: init, final: rest }
      }
    }
  }

  return { initial: '', final: pinyin }
}

export function pinyinToKeys(rawPinyin) {
  const pinyin = normalizePinyinSyllable(rawPinyin)
  if (!pinyin) return null

  if (ZERO_INITIAL_SINGLES.has(pinyin)) {
    return [pinyin, pinyin]
  }

  if (ZERO_INITIAL_PAIRS.has(pinyin)) {
    return [pinyin[0], pinyin[1]]
  }

  if (ZERO_INITIAL_TRIPLES.has(pinyin)) {
    return [pinyin[0], FINAL_MAP[pinyin]]
  }

  const { initial, final } = parsePinyin(pinyin)
  if (!initial || !final) return null

  const initialKey = INITIAL_MAP[initial]
  const finalKey = FINAL_MAP[final]
  if (!initialKey || !finalKey) return null

  return [initialKey, finalKey]
}

export const KEYBOARD_ROWS = [
  [
    { key: 'q', initials: ['q'], finals: ['iu'], labelTop: 'Q', labelBottom: 'iu' },
    { key: 'w', initials: ['w'], finals: ['ei'], labelTop: 'W', labelBottom: 'ei' },
    { key: 'e', initials: [], finals: ['e'], labelTop: 'E', labelBottom: 'e' },
    { key: 'r', initials: ['r'], finals: ['uan'], labelTop: 'R', labelBottom: 'uan' },
    { key: 't', initials: ['t'], finals: ['ue', 've'], labelTop: 'T', labelBottom: 'ue/ve' },
    { key: 'y', initials: ['y'], finals: ['un', 'vn'], labelTop: 'Y', labelBottom: 'un/vn' },
    { key: 'u', initials: ['sh'], finals: ['u'], labelTop: 'U', labelBottom: 'sh/u' },
    { key: 'i', initials: ['ch'], finals: ['i'], labelTop: 'I', labelBottom: 'ch/i' },
    { key: 'o', initials: [], finals: ['o', 'uo'], labelTop: 'O', labelBottom: 'o/uo' },
    { key: 'p', initials: ['p'], finals: ['ie'], labelTop: 'P', labelBottom: 'ie' },
    { key: '[', initials: [], finals: [], labelTop: '「', labelBottom: '[', punct: true },
    { key: ']', initials: [], finals: [], labelTop: '」', labelBottom: ']', punct: true },
  ],
  [
    { key: 'a', initials: [], finals: ['a'], labelTop: 'A', labelBottom: 'a' },
    { key: 's', initials: ['s'], finals: ['ong', 'iong'], labelTop: 'S', labelBottom: 'ong/iong' },
    { key: 'd', initials: ['d'], finals: ['ai'], labelTop: 'D', labelBottom: 'ai' },
    { key: 'f', initials: ['f'], finals: ['en'], labelTop: 'F', labelBottom: 'en' },
    { key: 'g', initials: ['g'], finals: ['eng'], labelTop: 'G', labelBottom: 'eng' },
    { key: 'h', initials: ['h'], finals: ['ang'], labelTop: 'H', labelBottom: 'ang' },
    { key: 'j', initials: ['j'], finals: ['an'], labelTop: 'J', labelBottom: 'an' },
    { key: 'k', initials: ['k'], finals: ['ing', 'uai'], labelTop: 'K', labelBottom: 'ing/uai' },
    { key: 'l', initials: ['l'], finals: ['iang', 'uang'], labelTop: 'L', labelBottom: 'iang/uang' },
    { key: ';', initials: [], finals: [], labelTop: '；', labelBottom: ';', punct: true },
    { key: "'", initials: [], finals: [], labelTop: "'", labelBottom: "'", punct: true },
  ],
  [
    { key: 'z', initials: ['z'], finals: ['ou'], labelTop: 'Z', labelBottom: 'ou' },
    { key: 'x', initials: ['x'], finals: ['ia', 'ua'], labelTop: 'X', labelBottom: 'ia/ua' },
    { key: 'c', initials: ['c'], finals: ['ao'], labelTop: 'C', labelBottom: 'ao' },
    { key: 'v', initials: ['zh'], finals: ['ui', 'v'], labelTop: 'V', labelBottom: 'zh/ui' },
    { key: 'b', initials: ['b'], finals: ['in'], labelTop: 'B', labelBottom: 'in' },
    { key: 'n', initials: ['n'], finals: ['iao'], labelTop: 'N', labelBottom: 'iao' },
    { key: 'm', initials: ['m'], finals: ['ian'], labelTop: 'M', labelBottom: 'ian' },
    { key: ',', initials: [], finals: [], labelTop: '，', labelBottom: ',', punct: true },
    { key: '.', initials: [], finals: [], labelTop: '。', labelBottom: '.', punct: true },
    { key: '/', initials: [], finals: [], labelTop: '、', labelBottom: '/', punct: true },
  ],
  [
    { key: ' ', initials: [], finals: [], labelTop: '空格', labelBottom: '', wide: true },
  ],
]
