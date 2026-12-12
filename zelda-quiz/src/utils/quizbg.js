// 答题页背景：在卢比兑换所（pages/shop）里把已兑换的图片设为答题页背景。
// 只存在本机（store.js 的 zq_quiz_bg），存的是奖品 id；没设过、或那件奖品已经下架，就用默认纯色背景。
import { getItem, setItem } from './store.js'
import { PRIZES, DEFAULT_BG } from '../data/prizes.js'

const KEY = 'zq_quiz_bg'

function find(id) {
  return PRIZES.find((p) => p.id === id && (p.free || p.src))
}

export function quizBgId() {
  const p = find(getItem(KEY))
  return p ? p.id : DEFAULT_BG.id
}

export function setQuizBg(id) {
  setItem(KEY, find(id) ? id : DEFAULT_BG.id)
}

// 答题页用的图片地址；'' = 默认纯色背景
export function quizBgSrc() {
  const p = find(quizBgId())
  return (p && p.src) || ''
}
