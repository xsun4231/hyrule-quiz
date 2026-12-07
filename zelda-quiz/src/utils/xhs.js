// 小红书「小工具」容器能力适配（仅 H5 产物使用）。
// 契约来源：https://miniapp-sandbox.xiaohongshu.com/minitool/doc §3
// 所有调用都先做存在性检测，普通浏览器中 window.xhs 为 undefined，走降级路径。

function miniTool() {
  const xhs = typeof window !== 'undefined' ? window.xhs : undefined
  return (xhs && xhs.miniTool) || null
}

function has(name) {
  const m = miniTool()
  return !!m && typeof m[name] === 'function'
}

export function inXhs() {
  return !!miniTool()
}

// ---------- 客户端版本（§3.6） ----------
// buildVersion 末 3 位是编译序号；取不到有效值时为 null（版本未知），不能当成低版本处理。
function readBuildVersion(launchOptions) {
  const env = launchOptions && launchOptions.miniToolEnv
  const value = env && env.buildVersion
  if (typeof value !== 'number' && typeof value !== 'string') return null
  if (!/^[1-9]\d{6,}$/.test(String(value))) return null
  const version = Number(value)
  return Number.isSafeInteger(version) ? version : null
}

let buildVersionPromise = null
export function getBuildVersion() {
  if (buildVersionPromise) return buildVersionPromise
  buildVersionPromise = (async () => {
    const xhs = typeof window !== 'undefined' ? window.xhs : undefined
    const sync = readBuildVersion(xhs && xhs.launchOptions)
    if (sync !== null) return sync
    if (!has('getLaunchOptions')) return null
    try {
      return readBuildVersion(await miniTool().getLaunchOptions())
    } catch (e) {
      return null
    }
  })()
  return buildVersionPromise
}

async function atLeast(minClientVersion) {
  const v = await getBuildVersion()
  return v !== null && Math.floor(v / 1000) >= minClientVersion
}

// ---------- 存储（§3.7）：9.46+ 用 Storage JS API，确认是低版本才降级到 localStorage ----------
// 返回 'xhs' | 'local' | 'none'。容器里版本未知时不得走浏览器存储（§3.6），只在内存里保留。
const STORAGE_MIN = 9460
let storageModePromise = null

function storageMode() {
  if (storageModePromise) return storageModePromise
  storageModePromise = (async () => {
    if (!inXhs()) return 'local' // 普通浏览器（本地调试）
    const v = await getBuildVersion()
    if (v === null) return 'none'
    if (Math.floor(v / 1000) >= STORAGE_MIN) return has('setStorage') && has('getStorage') ? 'xhs' : 'none'
    return 'local'
  })()
  return storageModePromise
}

export async function storageGet(key) {
  try {
    const mode = await storageMode()
    if (mode === 'xhs') {
      const res = await miniTool().getStorage({ key })
      return res && res.data != null ? JSON.parse(res.data) : null
    }
    if (mode === 'none') return null
    const raw = window.localStorage.getItem(key)
    return raw == null ? null : JSON.parse(raw)
  } catch (e) {
    return null
  }
}

export async function storageSet(key, value) {
  let data
  try {
    data = JSON.stringify(value)
  } catch (e) {
    return false
  }
  try {
    const mode = await storageMode()
    if (mode === 'xhs') {
      await miniTool().setStorage({ key, data })
      return true
    }
    if (mode === 'none') return false
    window.localStorage.setItem(key, data)
    return true
  } catch (e) {
    return false
  }
}

// ---------- 云存储（§3.15，内测，9.51+） ----------
// 「用户 × 小工具」隔离，换设备可恢复。不可用时（版本低 / 方法缺失 / 未授权 1006）返回 unavailable，调用方只用本地存档。
const CLOUD_MIN = 9510
const CLOUD_METHODS = ['addCloudStorage', 'updateCloudStorage', 'queryCloudStorage', 'removeCloudStorage']
let cloudDenied = false

async function cloudTool() {
  if (cloudDenied || !CLOUD_METHODS.every(has)) return null
  if (!(await atLeast(CLOUD_MIN))) return null
  return miniTool()
}

function cloudError(e) {
  const code = e && (e.errCode !== undefined ? e.errCode : e.code)
  if (String(code) === '1006') cloudDenied = true // 未授权：本次会话不再尝试
  return code
}

// 取某个分类的全部记录。返回 { ok: true, items } | { ok: false, unavailable?, code? }
// 读失败整次 reject，不能当成“没有数据”。
export async function cloudQueryAll(collection) {
  const m = await cloudTool()
  if (!m) return { ok: false, unavailable: true }
  const items = []
  let cursor
  try {
    for (let page = 0; page < 20; page++) {
      const res = await m.queryCloudStorage(cursor ? { collection, cursor } : { collection })
      ;((res && res.items) || []).forEach((it) => items.push(it))
      if (!res || !res.hasMore || !res.nextCursor) break
      cursor = res.nextCursor
    }
    return { ok: true, items }
  } catch (e) {
    const code = cloudError(e)
    return { ok: false, unavailable: cloudDenied, code }
  }
}

// 新增一条。返回 { status: 'SUCCESS' | 'FAILED' | 'UNKNOWN', id }
export async function cloudAdd(collection, content) {
  const m = await cloudTool()
  if (!m) return { status: 'FAILED', id: '' }
  try {
    const res = await m.addCloudStorage({ collection, items: [{ content }] })
    const r = (res && res.data && res.data[0]) || {}
    return { status: r.status || 'UNKNOWN', id: r.id || '' }
  } catch (e) {
    cloudError(e)
    return { status: 'UNKNOWN', id: '' }
  }
}

// 整行覆盖一条。返回 'SUCCESS' | 'FAILED' | 'UNKNOWN'
export async function cloudUpdate(collection, id, content) {
  const m = await cloudTool()
  if (!m) return 'FAILED'
  try {
    const res = await m.updateCloudStorage({ collection, items: [{ id, content }] })
    const r = (res && res.data && res.data[0]) || {}
    return r.status || 'UNKNOWN'
  } catch (e) {
    cloudError(e)
    return 'UNKNOWN'
  }
}

export async function cloudRemove(collection, ids) {
  const m = await cloudTool()
  if (!m || !ids.length) return
  try {
    await m.removeCloudStorage({ collection, ids })
  } catch (e) {
    cloudError(e)
  }
}

// ---------- 排行榜（§3.16，内测，9.51+） ----------
// 上传创服平台时必须勾选「用户头像昵称授权」，否则一律 1005：隐藏入口、降级。
// 失败一律返回 { ok: false, code }，code 取 errCode（网关层失败没有 errCode 时为 null）。
const RANK_MIN = 9510
const RANK_METHODS = ['submitScore', 'getRankList', 'getMyRank']
let rankDenied = false

async function rankTool() {
  if (rankDenied || !RANK_METHODS.every(has)) return null
  if (!(await atLeast(RANK_MIN))) return null
  return miniTool()
}

function rankFail(e) {
  const raw = e && e.errCode !== undefined ? e.errCode : null
  const code = raw === null ? null : Number(raw)
  if (code === 1005) rankDenied = true // 未授权：本次会话不再尝试，入口隐藏
  return { ok: false, code }
}

// 排行榜能不能用（决定显不显示入口）
export async function rankAvailable() {
  return !!(await rankTool())
}

// 提交成绩。返回 { ok: true, best }（best = 总榜历史最高分）| { ok: false, code }
export async function rankSubmit(board, score) {
  const m = await rankTool()
  if (!m) return { ok: false, code: 'unavailable' }
  try {
    const res = await m.submitScore({ board, score })
    return { ok: true, best: res && typeof res.score === 'number' ? res.score : null }
  } catch (e) {
    return rankFail(e)
  }
}

// 前 100 名。返回 { ok: true, list: [{ rank, score, nickname }] } | { ok: false, code }
export async function rankList(board, period) {
  const m = await rankTool()
  if (!m) return { ok: false, code: 'unavailable' }
  try {
    const res = await m.getRankList({ board, period })
    return { ok: true, list: (res && Array.isArray(res.data) && res.data) || [] }
  } catch (e) {
    return rankFail(e)
  }
}

// 本人名次。返回 { ok: true, status, rank, score } | { ok: false, code }
export async function rankMine(board, period) {
  const m = await rankTool()
  if (!m) return { ok: false, code: 'unavailable' }
  try {
    const res = (await m.getMyRank({ board, period })) || {}
    return { ok: true, status: res.status || 'NOT_PARTICIPATING', rank: res.rank == null ? null : res.rank, score: res.score == null ? null : res.score }
  } catch (e) {
    return rankFail(e)
  }
}

// ---------- 振动（§3.13，9.50+） ----------
export async function vibrateLight() {
  if (!has('vibrateShort') || !(await atLeast(9500))) return
  try {
    await miniTool().vibrateShort({ type: 'light' })
  } catch (e) {}
}

// ---------- 图片：base64 → 临时文件（§3.5） ----------
async function toFilePath(dataUrl) {
  if (!has('writeTempFile')) return dataUrl
  try {
    const res = await miniTool().writeTempFile({ data: dataUrl })
    return (res && res.filePath) || dataUrl
  } catch (e) {
    return dataUrl
  }
}

// 保存到相册（§3.4，9.42+）。返回 'ok' | 'unsupported' | 'fail'
export async function saveImage(dataUrl) {
  if (!has('saveImageToPhotosAlbum') || !(await atLeast(9420))) return 'unsupported'
  try {
    const filePath = await toFilePath(dataUrl)
    await miniTool().saveImageToPhotosAlbum({ filePath })
    return 'ok'
  } catch (e) {
    return 'fail'
  }
}

// 带图发布笔记（§3.3）。返回 'ok' | 'unsupported' | 'fail'
export async function postNoteWithImage(dataUrl, title, content) {
  if (!has('postNote')) return 'unsupported'
  try {
    const url = await toFilePath(dataUrl)
    await miniTool().postNote({
      title: title.slice(0, 20),
      content: content.slice(0, 1000),
      pageType: 'photo_publish',
      mediaInfo: { image_resources: [{ url }] },
    })
    return 'ok'
  } catch (e) {
    return 'fail'
  }
}
