// 卢比钱包（存档）
//
// 规则：每天第一次答题（10 题）答对一题得 1 卢比，答错不扣；当天之后再答只算练习，不再得卢比。
// 第一次答题从「答第一题」那一刻算起：中途退出，已经拿到的卢比保留，但当天不能再领。
//
// 用时：同一轮（当天第一次答题）答完 10 题时记下所用时间（毫秒）；中途退出的那天不记用时，之后的练习也不记。
//
// 存档是按天记账：
//   days  = { 'YYYY-MM-DD': 当天得到的卢比 }，总数 = 各天相加
//   times = { 'YYYY-MM-DD': 当天第一次完成答题所用毫秒 }
// 本地存一份（store.js），在小红书 9.51+ 且已授权时再同步到云存储（xhs.js，§3.15），换手机能恢复。
// 本地和云端合并：卢比每天取较大值（不会算两次，也不会丢）；用时每天保留先记下的那份（已有的不被覆盖，两份都有时取较短的）。
//
// 兑换（pages/shop）：卢比可以花掉换奖品，记在 owned = { 奖品 id: 兑换时花的卢比 }。
//   可用余额 = 累计得到的卢比 − 兑换花掉的卢比。排行榜仍按「累计得到」算，花掉不影响名次。
//   owned 和 days 一起同步到云端，合并时取并集（兑换过的奖品不会丢，也不会扣两次）。

import { reactive } from 'vue'
import { getItem, setItem, storeReady } from './store.js'
import { todayKey } from './quiz.js'
import { submitRupees, rupeeScores } from './leaderboard.js'
import { PRIZES } from '../data/prizes.js'
// #ifdef H5
import { cloudQueryAll, cloudAdd, cloudUpdate, cloudRemove } from './xhs.js'
// #endif

const KEY = 'zq_wallet'
const COLLECTION = 'wallet'
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const MAX_PER_DAY = 10
const MAX_MS = 24 * 3600 * 1000
const PRIZE_RE = /^[a-z]+:[a-z0-9_]+$/ // 奖品 id，如 'cover:botw'
const MAX_PRICE = 1000
const LIVE_PRIZES = {} // 现在还在架上的奖品 id
PRIZES.forEach((p) => { LIVE_PRIZES[p.id] = true })

// 页面直接读这个对象显示
export const wallet = reactive({
  total: 0, // 累计得到的卢比（排行榜用）
  spent: 0, // 兑换花掉的卢比
  balance: 0, // 可用余额 = total - spent（显示在钱包里的数字）
  owned: {}, // 已兑换的奖品 { id: 花费 }
  today: null, // 今天已得的卢比；null = 今天还没开始第一次答题
  todayMs: null, // 今天第一次完成答题的用时（毫秒）；null = 今天还没完成
  cloud: 'off', // 'off' 不可用 | 'syncing' | 'ok' | 'error'
})

function cleanTimes(times) {
  const out = {}
  if (!times || typeof times !== 'object') return out
  Object.keys(times).forEach((d) => {
    const ms = Math.floor(Number(times[d]))
    if (DATE_RE.test(d) && ms > 0 && ms <= MAX_MS) out[d] = ms
  })
  return out
}

function mergeTimes(a, b) {
  const out = Object.assign({}, a)
  Object.keys(b).forEach((d) => {
    out[d] = d in out ? Math.min(out[d], b[d]) : b[d]
  })
  return out
}

function cleanDays(days) {
  const out = {}
  if (!days || typeof days !== 'object') return out
  Object.keys(days).forEach((d) => {
    const n = Math.floor(Number(days[d]))
    if (DATE_RE.test(d) && n >= 0) out[d] = Math.min(n, MAX_PER_DAY)
  })
  return out
}

function mergeDays(a, b) {
  const out = Object.assign({}, a)
  Object.keys(b).forEach((d) => {
    out[d] = Math.max(out[d] || 0, b[d])
  })
  return out
}

function cleanOwned(owned) {
  const out = {}
  if (!owned || typeof owned !== 'object') return out
  Object.keys(owned).forEach((id) => {
    const n = Math.floor(Number(owned[id]))
    if (PRIZE_RE.test(id) && n >= 0 && n <= MAX_PRICE) out[id] = n
  })
  return out
}

// 并集；同一件奖品两边记的价格不同时取较大的（结果确定，两台手机合并出来一样）
function mergeOwned(a, b) {
  const out = Object.assign({}, a)
  Object.keys(b).forEach((id) => {
    out[id] = id in out ? Math.max(out[id], b[id]) : b[id]
  })
  return out
}

function sameDays(a, b) {
  const ka = Object.keys(a)
  return ka.length === Object.keys(b).length && ka.every((d) => a[d] === b[d])
}

function load() {
  const w = getItem(KEY)
  return {
    days: cleanDays(w && w.days),
    times: cleanTimes(w && w.times),
    owned: cleanOwned(w && w.owned),
    cloudId: (w && w.cloudId) || '',
    dirty: !!(w && w.dirty),
  }
}

function save(w) {
  setItem(KEY, w)
  refresh(w)
}

function refresh(w) {
  wallet.total = Object.keys(w.days).reduce((s, d) => s + w.days[d], 0)
  // 已下架的奖品不算花费：兑换记录还留着，但卢比退回给玩家
  wallet.spent = Object.keys(w.owned).reduce((s, id) => s + (LIVE_PRIZES[id] ? w.owned[id] : 0), 0)
  wallet.balance = Math.max(0, wallet.total - wallet.spent) // 两台手机离线各自兑换过时可能透支，显示为 0
  wallet.owned = Object.assign({}, w.owned)
  const t = todayKey()
  wallet.today = t in w.days ? w.days[t] : null
  wallet.todayMs = t in w.times ? w.times[t] : null
}

// 过了零点回到主页时调用，把「今天」的数字刷新
export function refreshWallet() {
  refresh(load())
}

// App 启动时调用：读本地存档，再和云端对一次账
export function initWallet() {
  return storeReady().then(() => {
    refresh(load())
    syncWallet()
  })
}

// 这一天还能不能领卢比
export function canEarn(date = todayKey()) {
  return !(date in load().days)
}

// 答第一题时调用：把这一天记为“已开始”。返回 false 表示这一天已经领过（比如另一个页面刚领了）。
export function beginDailyRun(date) {
  const w = load()
  if (date in w.days) return false
  w.days[date] = 0
  w.dirty = true
  save(w)
  return true
}

export function addRupee(date) {
  const w = load()
  w.days[date] = Math.min((w.days[date] || 0) + 1, MAX_PER_DAY)
  w.dirty = true
  save(w)
}

// 当天第一次答题答完 10 题时调用：记下所用时间。已经记过就不再覆盖，返回 false。
export function recordFinish(date, ms) {
  const w = load()
  const v = Math.floor(Number(ms))
  if (date in w.times || !(v > 0 && v <= MAX_MS)) return false
  w.times[date] = v
  w.dirty = true
  save(w)
  return true
}

// 兑换一件奖品。返回 'ok' | 'owned'（已经换过）| 'poor'（卢比不够）
export function redeem(id, price) {
  const p = Math.floor(Number(price))
  if (!PRIZE_RE.test(id) || !(p >= 0 && p <= MAX_PRICE)) throw new Error(`bad prize ${id} ${price}`)
  const w = load()
  if (id in w.owned) return 'owned'
  refresh(w)
  if (wallet.balance < p) return 'poor'
  w.owned[id] = p
  w.dirty = true
  save(w)
  syncWallet()
  return 'ok'
}

// 显示用：61234 → '1:01'
export function formatMs(ms) {
  const s = Math.round(ms / 1000)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

// 答题记录页用：每天得到的卢比和用时（已和云端合并过）
export function walletLedger() {
  const w = load()
  return { days: w.days, times: w.times }
}

// 本周（周一到今天，北京时间）得到的卢比
export function weekRupees() {
  return rupeeScores(load()).week.score
}

// 某天第一次完成答题的用时（毫秒），没有就是 null
export function finishTime(date = todayKey()) {
  const t = load().times
  return date in t ? t[date] : null
}

// ---------- 云同步 ----------
// 只在启动和一轮答题结束时调用（云接口有限频，不要每题都写）。并发调用会合并成一次。
let syncing = null
export function syncWallet() {
  // 排行榜：先按本机账本交一次（刚答完马上能看到自己），云端合并完（成功与否）再交一次；
  // leaderboard.js 只在分数变大时才真的提交
  submitRupees(walletLedger())
  if (!syncing) syncing = doSync().catch(() => { wallet.cloud = 'error' }).then(() => { syncing = null; submitRupees(walletLedger()) })
  return syncing
}

async function doSync() {
  // #ifdef H5
  const res = await cloudQueryAll(COLLECTION)
  if (!res.ok) {
    wallet.cloud = res.unavailable ? 'off' : 'error'
    return
  }
  wallet.cloud = 'syncing'
  const records = res.items.filter((it) => it && it.id && it.content && it.content.days)

  // 云端所有记录（正常只有一条）合进本地；旧记录（v1）没有 times、v2 没有 owned，按空处理
  let w = load()
  let merged = w.days
  let mergedTimes = w.times
  let mergedOwned = w.owned
  records.forEach((it) => {
    merged = mergeDays(merged, cleanDays(it.content.days))
    mergedTimes = mergeTimes(mergedTimes, cleanTimes(it.content.times))
    mergedOwned = mergeOwned(mergedOwned, cleanOwned(it.content.owned))
  })
  if (!sameDays(merged, w.days) || !sameDays(mergedTimes, w.times) || !sameDays(mergedOwned, w.owned)) {
    w.days = merged
    w.times = mergedTimes
    w.owned = mergedOwned
    save(w)
  }

  const primary = records.find((it) => it.id === w.cloudId) || records[0]
  const extras = records.filter((it) => it !== primary)
  if (
    primary && !extras.length &&
    sameDays(cleanDays(primary.content.days), merged) &&
    sameDays(cleanTimes(primary.content.times), mergedTimes) &&
    sameDays(cleanOwned(primary.content.owned), mergedOwned)
  ) {
    w.cloudId = primary.id
    w.dirty = false
    save(w)
    wallet.cloud = 'ok'
    return
  }

  // 还没领过任何卢比：不用在云端建空记录
  if (!primary && !Object.keys(merged).length) {
    wallet.cloud = 'ok'
    return
  }

  const content = { v: 3, days: merged, times: mergedTimes, owned: mergedOwned }
  let status
  let id = primary ? primary.id : ''
  if (primary) {
    status = await cloudUpdate(COLLECTION, primary.id, content)
  } else {
    const r = await cloudAdd(COLLECTION, content)
    status = r.status
    id = r.id
  }

  // 写入期间本地可能又记了卢比，重新读一次再落标记
  w = load()
  if (status === 'SUCCESS') {
    if (extras.length) await cloudRemove(COLLECTION, extras.map((it) => it.id)) // 多余记录已合进主记录
    w.cloudId = id
    w.dirty = !sameDays(w.days, merged) || !sameDays(w.times, mergedTimes) || !sameDays(w.owned, mergedOwned)
    wallet.cloud = 'ok'
  } else {
    // FAILED 下次重放；UNKNOWN 下次启动先查云端对账，不会重复新增
    w.dirty = true
    wallet.cloud = 'error'
  }
  save(w)
  // #endif
}
