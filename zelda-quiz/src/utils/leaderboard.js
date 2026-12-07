// 排行榜（小红书小工具 §3.16，内测，9.51+）
//
// 两个榜：
//   rupee  卢比榜：平台每个周期只保留每人的「最好成绩」，不会累加，所以三个周期各用一个榜位：
//          今日（榜位 3 的日榜）= 当天第一次答完 10 题得的卢比，同分用时短的在前；
//          本周（榜位 4 的周榜）= 周一到今天的卢比合计，一周内只增不减，最好成绩就是最新合计；
//          总榜（榜位 1 的总榜）= 钱包累计卢比，同理。账本已由 wallet.js 跨设备合并，这里直接用。
//   speed  速度榜（榜位 2）：一轮 10 题的平均每题用时（秒），越少越好。
//          平台按分数从高到低排，所以提交「负的秒数」，显示时再取正。每个周期保留每人最快的一轮。
//          只收每天第一次完整答完、且答对不少于 SPEED_MIN_CORRECT 题的那一轮（防止乱点刷榜）。
//          用时只算“看到题目到作答”的时间，不含看答案反馈的时间。
// 换期由平台决定：日榜北京时间每天 0 点、周榜每周一 0 点清零，「今天」见 day.js。
//
// 昵称由平台填充，只在内存里缓存 45 秒用于展示，不落本地存储（平台规定不得自行采集或存储）。
// 非小红书环境 / 低版本 / 未授权（1005）时 available() 为 false，入口隐藏。

// #ifdef H5
import { rankAvailable, rankSubmit, rankList, rankMine } from './xhs.js'
// #endif
import { todayKey, mondayOf } from './day.js'

export const BOARDS = {
  rupee: { board: { day: 3, week: 4, all: 1 }, name: '卢比榜', periods: ['day', 'week', 'all'] },
  speed: { board: { day: 2, week: 2, all: 2 }, name: '速度榜', periods: ['day', 'week', 'all'] },
}
export const PERIOD_NAMES = { day: '今日', week: '本周', month: '本月', all: '总榜' }
export const SPEED_MIN_CORRECT = 7

const CACHE_MS = 45 * 1000
const RETRY_DELAYS = [500, 1000, 2000, 4000] // 2002 榜单未就绪：有限次退避
const GIVE_UP = [2004, 1005, 1001, 10001, 1004, 'unavailable'] // 结果未知 / 不可用 / 参数问题：不重发

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const cache = {} // key = `${board}|${period}` -> { at, data }

export function available() {
  // #ifdef H5
  return rankAvailable()
  // #endif
  // #ifndef H5
  return Promise.resolve(false)
  // #endif
}

function dropCache(board) {
  Object.keys(cache).forEach((k) => { if (k.indexOf(board + '|') === 0) delete cache[k] })
}

// 显示用：把成绩换成文字
export function scoreText(kind, score) {
  if (score == null) return '—'
  return kind === 'speed' ? `${Math.abs(score).toFixed(1)} 秒/题` : String(score)
}

// ---------- 卢比榜：提交今日成绩 / 本周累计 / 钱包总数 ----------
// 今日榜的分数：卢比多的在前，卢比相同用时短的在前。
// 合成一个整数 卢比 * 10000 + (9999 - 用时秒)，显示时再拆开。用时超过 9999 秒按 9999 秒算。
export function packDay(rupees, ms) {
  return rupees * 10000 + 9999 - Math.min(9999, Math.max(0, Math.round(ms / 1000)))
}

export function unpackDay(score) {
  const rupees = Math.floor(score / 10000)
  return { score: rupees, sec: 9999 - (score - rupees * 10000) }
}

// 按账本（{ days, times }，见 wallet.js）算出各周期该交的分数；没有就是 0，不交
export function rupeeScores(ledger, today = todayKey()) {
  const { days, times } = ledger
  const monday = mondayOf(today)
  let total = 0
  let week = 0
  Object.keys(days).forEach((d) => {
    total += days[d]
    if (d >= monday && d <= today) week += days[d]
  })
  return {
    all: { key: 'all', score: total },
    week: { key: monday, score: week },
    // 今日榜只收答完 10 题的那一轮（中途退出的那天没有 times）
    day: { key: today, score: days[today] > 0 && times[today] > 0 ? packDay(days[today], times[today]) : 0 },
  }
}

// 钱包同步前后各调用一次（启动时、每轮计卢比的答题结束时）。每期只在分数比上次提交的大时才提交；
// 失败了下次同步会按账本重新算，不用另存待提交的成绩。
const submitted = {} // `${period}|${期}` -> 已提交的最高分
let submitting = null
let pending = null

export function submitRupees(ledger) {
  pending = ledger
  if (!submitting) submitting = drain().then(() => { submitting = null })
  return submitting
}

async function drain() {
  // #ifdef H5
  while (pending) {
    const ledger = pending
    pending = null
    for (const period of BOARDS.rupee.periods) {
      // 每次提交前现算：刚好跨零点时不会把昨天的成绩交进新一期
      const { key, score } = rupeeScores(ledger)[period]
      const id = period + '|' + key
      if (!(score > (submitted[id] || 0)) || score > 1000000) continue
      const board = BOARDS.rupee.board[period]
      const res = await rankSubmit(board, score)
      if (res.ok) dropCache(board)
      // 其他失败（限频、网络等）不记，下次同步时再交
      if (res.ok || GIVE_UP.indexOf(res.code) >= 0) submitted[id] = score
    }
  }
  // #endif
}

// ---------- 速度榜：提交一轮的平均每题用时 ----------
// answers = [{ ok, ms }]（每题从看到题目到作答的毫秒）。
// 返回 { ok: true, sec } | { ok: false, reason: 'incomplete' | 'accuracy' | 'invalid', correct? }
export function speedOf(answers) {
  if (!answers || answers.length < 10) return { ok: false, reason: 'incomplete' }
  const correct = answers.filter((a) => a.ok).length
  if (correct < SPEED_MIN_CORRECT) return { ok: false, reason: 'accuracy', correct }
  const total = answers.reduce((s, a) => s + Math.max(0, Number(a.ms) || 0), 0)
  const sec = Math.round(total / answers.length / 10) / 100 // 保留两位小数
  return sec > 0 ? { ok: true, sec } : { ok: false, reason: 'invalid' }
}

let speedSubmitting = Promise.resolve()
export function submitSpeed(sec) {
  const s = Number(sec)
  if (!(s > 0) || s > 3600) return speedSubmitting
  speedSubmitting = speedSubmitting.then(async () => {
    // #ifdef H5
    const res = await rankSubmit(BOARDS.speed.board.all, -s)
    if (res.ok) dropCache(BOARDS.speed.board.all)
    // 失败不重试：限频 / 网络问题时这一轮就不上榜了，2004 按平台要求不能重发
    // #endif
  })
  return speedSubmitting
}

// ---------- 读取 ----------
// 返回 { state: 'ok', list, mine } | { state: 'denied' } | { state: 'error', code }
// mine = { status, rank, score }，status 见平台文档（EXACT / OVER_LIMIT / NO_SCORE / NOT_PARTICIPATING）
export async function loadBoard(kind = 'rupee', period = 'all', force = false) {
  const board = BOARDS[kind].board[period]
  const key = `${board}|${period}|${todayKey()}` // 带上日期，过了零点不再用昨天的缓存
  const hit = cache[key]
  if (!force && hit && Date.now() - hit.at < CACHE_MS) return hit.data
  // #ifdef H5
  // 先把刚得的成绩交上去，免得榜上看不到自己
  if (kind === 'rupee' && submitting) await submitting
  if (kind === 'speed') await speedSubmitting
  for (let i = 0; ; i++) {
    const [list, mine] = await Promise.all([rankList(board, period), rankMine(board, period)])
    const fail = !list.ok ? list : !mine.ok ? mine : null
    if (!fail) {
      let data = { state: 'ok', list: list.list, mine }
      if (kind === 'rupee' && period === 'day') {
        // 拆成卢比（score）和用时（sec）
        const open = (r) => (r.score == null ? r : Object.assign({}, r, unpackDay(r.score)))
        data = { state: 'ok', list: list.list.map(open), mine: open(mine) }
      }
      cache[key] = { at: Date.now(), data }
      return data
    }
    if (fail.code === 1005 || fail.code === 'unavailable') return { state: 'denied' }
    if (fail.code === 2002 && i < RETRY_DELAYS.length) {
      await sleep(RETRY_DELAYS[i])
      continue
    }
    return { state: 'error', code: fail.code }
  }
  // #endif
  // #ifndef H5
  return { state: 'denied' }
  // #endif
}
