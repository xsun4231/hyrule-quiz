// 抖音版用它顶替 utils/xhs.js（见 vite.config.js）：存档走 localStorage，其余能力一律“不可用”。
// 互动空间禁用网络请求，文档里也没有排行榜、云存储、相册接口，所以这里没有任何外部调用。
export async function storageGet(key) {
  try {
    const raw = window.localStorage.getItem(key)
    return raw == null ? null : JSON.parse(raw)
  } catch (e) {
    return null
  }
}

export async function storageSet(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch (e) {
    return false
  }
}

const unavailable = async () => ({ ok: false, unavailable: true, code: 'unavailable' })
export const cloudQueryAll = unavailable
export const cloudAdd = async () => ({ status: 'FAILED', id: '' })
export const cloudUpdate = async () => 'FAILED'
export const cloudRemove = async () => {}
export const rankAvailable = async () => false
export const rankSubmit = unavailable
export const rankList = unavailable
export const rankMine = unavailable
export const vibrateLight = async () => {}
