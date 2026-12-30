import { QUESTIONS as ALL_QUESTIONS } from '../data/questions.js'
import { SERIES } from '../data/games.js'
import { getItem, setItem } from './store.js'
import { todayKey } from './day.js'
import { isKnown } from './known.js'

export const QUIZ_SIZE = 10

// 标了 scope: 'out' 的游戏外题目不出
const QUESTIONS = ALL_QUESTIONS.filter((q) => q.scope !== 'out')

export { todayKey }

function hash(str) {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function rng(seed) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function shuffle(arr, rand) {
  const a = arr.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// 同一天、同一题组，所有人抽到的 10 题和选项顺序都一样，方便在评论区对答案、比分数。
// 知识库挂毯页的「挑战本作 10 题」：mode 写成 'game:<作品id>'，只出这部作品的题，还没答对过的排前面。
// 这是练习，每次打开都重新抽，不算卢比、不上排行榜（quiz.vue 里判断）。
export function isGameMode(mode) {
  return typeof mode === 'string' && mode.indexOf('game:') === 0
}

export function buildDailyQuiz(mode = 'mix', date = todayKey()) {
  const game = isGameMode(mode) ? mode.slice(5) : ''
  const rand = rng(game ? hash(`${Date.now()}|${mode}`) : hash(`${date}|${mode}`))
  let picked
  if (game) {
    const pool = shuffle(QUESTIONS.filter((q) => q.game === game), rand)
    picked = pool.filter((q) => !isKnown(q.id)).concat(pool.filter((q) => isKnown(q.id)))
  } else if (mode === 'works') {
    // 正作巡礼：每部作品最多一道，凑满 10 部不同的作品
    const seen = {}
    picked = shuffle(QUESTIONS.filter((q) => q.game && q.game !== SERIES), rand).filter((q) => {
      if (seen[q.game]) return false
      seen[q.game] = true
      return true
    })
  } else {
    picked = shuffle(mode === 'mix' ? QUESTIONS : QUESTIONS.filter((q) => q.set === mode), rand)
  }
  return picked
    .slice(0, QUIZ_SIZE)
    .map((q) => {
      const order = shuffle(q.options.map((_, i) => i), rand)
      return {
        id: q.id,
        q: q.q,
        game: q.game || '',
        explain: q.explain || '',
        options: order.map((i) => q.options[i]),
        answer: order.indexOf(q.answer),
        // 打乱后每个选项的“风味”：'' | 'evil' | 'silly'
        vibes: order.map((i) => (q.vibe && q.vibe[i]) || ''),
        // 每个位置对应题库里的原选项下标，切换语言时靠它把译文排成同样的顺序
        order,
      }
    })
}

const LAST_KEY = 'zq_last_result'

export function saveResult(result) {
  setItem(LAST_KEY, result)
}

export function loadResult() {
  return getItem(LAST_KEY)
}

export function formatSeconds(ms) {
  return (Math.floor(ms / 100) / 10).toFixed(1)
}

export function formatTime(ms) {
  const s = Math.round(ms / 1000)
  return s >= 60 ? `${Math.floor(s / 60)}分${s % 60}秒` : `${s}秒`
}
