// 答题记录：只记每天第一次答题（能拿卢比的那一轮），练习轮不记。
//
// 每答一题就更新当天这条记录，所以中途退出的那天也有记录（标记为未答完）。
// 题干和选项文字原样存下来：以后题库改了，回看的仍然是当天真正答过的内容。
//
// 只存在本机（store.js）。卢比数和用时另由 wallet.js 同步到云端，所以换了手机，
// 记录页仍能列出每一天得了多少卢比，只是看不到逐题详情。
//
// 结构：{ days: { 'YYYY-MM-DD': Entry } }
//   Entry = { date, total, correct, done, earned, ms, persona,
//             qs: [{ id, game, q, picked, right }] }   picked / right 是选项文字，答对时 picked === right

import { getItem, setItem } from './store.js'

const KEY = 'zq_history'
const KEEP_DAYS = 60 // 逐题详情最多保留最近 60 天，避免存档越攒越大

function load() {
  const h = getItem(KEY)
  return { days: (h && h.days && typeof h.days === 'object') ? h.days : {} }
}

function save(h) {
  const dates = Object.keys(h.days).sort()
  dates.slice(0, Math.max(0, dates.length - KEEP_DAYS)).forEach((d) => { delete h.days[d] })
  setItem(KEY, h)
}

// 当天第一次答题时，每答一题调用一次
export function recordAnswer(date, total, q, pickedIndex) {
  const h = load()
  const e = h.days[date] || { date, total, correct: 0, done: false, earned: 0, ms: null, persona: '', qs: [] }
  if (e.done || e.qs.some((x) => x.id === q.id)) return
  const ok = pickedIndex === q.answer
  e.qs.push({ id: q.id, game: q.game, q: q.q, picked: q.options[pickedIndex], right: q.options[q.answer] })
  if (ok) e.correct++
  e.earned = e.correct
  h.days[date] = e
  save(h)
}

// 当天第一次答题答完 10 题时调用
export function recordFinish(date, ms, personaId) {
  const h = load()
  const e = h.days[date]
  if (!e || e.done) return
  e.done = true
  e.ms = ms
  e.persona = personaId
  save(h)
}

// 记录页用：把本机详情和钱包里的每日卢比（云端同步过的）合在一起，新的在前
//   walletDays  = { date: 卢比 }，walletTimes = { date: 毫秒 }
export function listHistory(walletDays = {}, walletTimes = {}) {
  const local = load().days
  const dates = {}
  Object.keys(local).forEach((d) => { dates[d] = true })
  Object.keys(walletDays).forEach((d) => { dates[d] = true })
  return Object.keys(dates).sort().reverse().map((d) => {
    const e = local[d]
    if (e) {
      return Object.assign({}, e, {
        earned: Math.max(e.earned, walletDays[d] || 0),
        ms: e.ms != null ? e.ms : (walletTimes[d] != null ? walletTimes[d] : null),
        detail: true,
      })
    }
    // 只有钱包记账（这个功能上线前的日子，或在另一台手机上答的）
    return { date: d, total: 10, correct: walletDays[d] || 0, done: walletTimes[d] != null, earned: walletDays[d] || 0, ms: walletTimes[d] != null ? walletTimes[d] : null, persona: '', qs: [], detail: false }
  })
}
