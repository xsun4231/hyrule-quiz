// 答对过的题：海拉鲁知识库的挂毯靠它点亮（data/tapestry/）。
//
// 和答题记录（history.js）不同：这里永久保存、不限天数，练习轮答对的也算。
// 只存题目 id 的列表，存在本机（store.js 的 zq_known）。
// 第一次用到时，从答题记录里把以前答对过的题补进来，老玩家打开知识库不会是一片空白。

import { getItem, setItem } from './store.js'
// #ifdef KB
import { itemsForQuestion } from '../data/tapestry/index.js'
// #endif
// #ifndef KB
const itemsForQuestion = () => []
// #endif

const KEY = 'zq_known'
const HISTORY_KEY = 'zq_history'
let set = null

function load() {
  if (set) return set
  const saved = getItem(KEY)
  set = new Set(saved && Array.isArray(saved.ids) ? saved.ids : [])
  if (!saved) {
    // 补录：答题记录里答对的题（picked === right）
    const h = getItem(HISTORY_KEY)
    const days = (h && h.days) || {}
    Object.keys(days).forEach((d) => {
      (days[d].qs || []).forEach((q) => { if (q.id && q.picked === q.right) set.add(q.id) })
    })
    save()
  }
  return set
}

function save() {
  setItem(KEY, { ids: Array.from(set) })
}

export function isKnown(qid) {
  return load().has(qid)
}

// 答对一道题时调用。返回这道题新点亮的挂毯元素（以前已经点亮的不算），没有就是空数组
export function markKnown(qid) {
  const s = load()
  const before = itemsForQuestion(qid).filter(({ item }) => !item.start && !item.unlock.some((id) => s.has(id)))
  if (s.has(qid)) return []
  s.add(qid)
  save()
  return before
}

// 挂毯元素是否点亮（start 的几块开局就亮着）
export function isLit(item) {
  if (item.start) return true
  const s = load()
  return item.unlock.some((id) => s.has(id))
}

export function litCount(items) {
  return items.filter(isLit).length
}
