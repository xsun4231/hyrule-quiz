// 跨平台键值存储：页面同步读写内存缓存，持久化在后台进行。
// H5（小红书小工具）：容器 Storage JS API，低版本降级 localStorage（见 xhs.js）
// 小程序（小红书 / 抖音 / 微信）：uni 同步存储
// #ifdef H5
import { storageGet, storageSet } from './xhs.js'
// #endif

export const KEYS = ['zq_last_result', 'zq_card_theme', 'zq_wallet', 'zq_history', 'zq_quiz_bg', 'zq_lang', 'zq_known', 'zq_puzzle']
const cache = {}

let readyPromise = null
export function storeReady() {
  if (readyPromise) return readyPromise
  // #ifdef H5
  readyPromise = Promise.all(
    KEYS.map((k) => storageGet(k).then((v) => { if (!(k in cache)) cache[k] = v }))
  ).then(() => {})
  // #endif
  // #ifndef H5
  KEYS.forEach((k) => {
    try { cache[k] = uni.getStorageSync(k) || null } catch (e) { cache[k] = null }
  })
  readyPromise = Promise.resolve()
  // #endif
  return readyPromise
}

export function getItem(key) {
  return key in cache ? cache[key] : null
}

export function setItem(key, value) {
  cache[key] = value
  // #ifdef H5
  storageSet(key, value)
  // #endif
  // #ifndef H5
  try { uni.setStorageSync(key, value) } catch (e) {}
  // #endif
}
