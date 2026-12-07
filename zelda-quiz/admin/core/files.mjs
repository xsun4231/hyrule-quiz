// 文件层：数据区块读写、原子写入、备份与恢复、版本号（rev）
//
// 数据仍然保存在 App 自己的源码文件里（questions.js、cast.js……），
// 每份数据被一对标记行包住：
//
//   // @admin-data QUESTIONS —— ……
//   export const QUESTIONS = [ ... ]
//   // @admin-data-end QUESTIONS
//
// 子系统只读写标记之间的内容，文件里其余的注释和代码原样保留。
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
export const SRC = path.join(ROOT, 'src')
export const ADMIN_DIR = path.join(ROOT, '.admin')
export const BACKUP_DIR = path.join(ADMIN_DIR, 'backups')
export const MAX_BACKUPS = 50

// 受管理的数据区块：名字 → 所在文件（相对项目根目录）
export const REGIONS = {
  SETS: 'src/data/questions.js',
  QUESTIONS: 'src/data/questions.js',
  CAST: 'src/data/cast.js',
  CHARACTERS: 'src/data/assets.js',
  CARD_THEMES: 'src/data/assets.js',
  ICONS: 'src/data/assets.js',
  QUESTION_SETS: 'src/data/assets.js',
  PERSONAS: 'src/utils/persona.js',
}

// 受管理的素材目录（备份 / rev 计算时一并考虑）
export const ASSET_DIRS = {
  chars: 'src/static/chars',
  cast: 'src/static/chars/cast',
  icons: 'src/static/icons',
}

export class AdminError extends Error {
  constructor(message, { code = 'invalid', errors = [], warnings = [], status = 400 } = {}) {
    super(message)
    this.code = code
    this.errors = errors
    this.warnings = warnings
    this.status = status
  }
}

export const abs = (rel) => path.join(ROOT, rel)
export const rel = (p) => path.relative(ROOT, p).split(path.sep).join('/')

const BEGIN = (name) => `// @admin-data ${name} `
const END = (name) => `// @admin-data-end ${name}`

function locate(lines, name, file) {
  const s = lines.findIndex((l) => l.startsWith(BEGIN(name)) || l === BEGIN(name).trim())
  const e = lines.findIndex((l, i) => i > s && l.trim() === END(name))
  if (s < 0 || e < 0) {
    throw new AdminError(`${file} 里找不到数据区块标记 ${name}（应有一行 "// @admin-data ${name}" 和一行 "${END(name)}"）`, { code: 'marker_missing', status: 500 })
  }
  return [s, e]
}

// 把区块里的 `export const NAME = <字面量>` 解析成数据。
// 区块只允许纯数据字面量（字符串、数字、布尔、数组、对象、注释），不允许引用变量。
export function readRegion(name) {
  const file = REGIONS[name]
  const lines = fs.readFileSync(abs(file), 'utf8').split('\n')
  const [s, e] = locate(lines, name, file)
  const body = lines.slice(s + 1, e).join('\n')
  const prefix = `export const ${name} = `
  const at = body.indexOf(prefix)
  if (at < 0) throw new AdminError(`${file} 的 ${name} 区块里没有 "${prefix}"`, { code: 'marker_missing', status: 500 })
  const literal = body.slice(at + prefix.length)
  try {
    // eslint-disable-next-line no-new-func
    return new Function(`"use strict"; return (${literal});`)()
  } catch (err) {
    throw new AdminError(`${file} 的 ${name} 区块不是合法的纯数据字面量：${err.message}`, { code: 'parse_failed', status: 500 })
  }
}

// 用新的代码替换区块内容，返回整个文件的新文本（不落盘）
export function replaceRegion(text, name, code, file) {
  const lines = text.split('\n')
  const [s, e] = locate(lines, name, file)
  return [...lines.slice(0, s + 1), code, ...lines.slice(e)].join('\n')
}

// ---------- 版本号 ----------
// 把所有受管理文件的内容做一次哈希。网页提交修改时带上它，
// 如果期间有人（CLI、另一个浏览器标签、手改源码）动过数据，就拒绝提交，避免互相覆盖。
export function computeRev() {
  const h = crypto.createHash('sha1')
  const files = new Set(Object.values(REGIONS))
  for (const f of [...files].sort()) h.update(f).update(fs.readFileSync(abs(f)))
  for (const d of Object.values(ASSET_DIRS)) {
    const dir = abs(d)
    if (!fs.existsSync(dir)) continue
    for (const name of fs.readdirSync(dir).sort()) {
      const p = path.join(dir, name)
      const st = fs.statSync(p)
      if (st.isFile()) h.update(`${d}/${name}:${st.size}:${st.mtimeMs}`)
    }
  }
  return h.digest('hex').slice(0, 12)
}

// ---------- 写入 + 备份 ----------
function stamp() {
  const d = new Date()
  const p = (n, w = 2) => String(n).padStart(w, '0')
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}-${p(d.getMilliseconds(), 3)}`
}

function atomicWrite(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const tmp = `${file}.admin-tmp-${process.pid}`
  fs.writeFileSync(tmp, data)
  fs.renameSync(tmp, file)
}

// 一次提交：changes = [{ file: 相对路径, data: Buffer|string|null }]，null 表示删除。
// 先把所有涉及的原文件备份，再逐个原子写入。返回备份编号。
export function commit(changes, label) {
  if (!changes.length) return null
  const id = `${stamp()}`
  const dir = path.join(BACKUP_DIR, id)
  fs.mkdirSync(dir, { recursive: true })
  const manifest = { id, label, time: new Date().toISOString(), files: [] }
  for (const c of changes) {
    const src = abs(c.file)
    if (fs.existsSync(src)) {
      const dst = path.join(dir, 'files', c.file)
      fs.mkdirSync(path.dirname(dst), { recursive: true })
      fs.copyFileSync(src, dst)
      manifest.files.push({ file: c.file, existed: true })
    } else {
      manifest.files.push({ file: c.file, existed: false })
    }
  }
  fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify(manifest, null, 2))
  for (const c of changes) {
    if (c.data === null) {
      if (fs.existsSync(abs(c.file))) fs.unlinkSync(abs(c.file))
    } else {
      atomicWrite(abs(c.file), c.data)
    }
  }
  pruneBackups()
  return id
}

function pruneBackups() {
  const all = listBackups()
  for (const b of all.slice(MAX_BACKUPS)) fs.rmSync(path.join(BACKUP_DIR, b.id), { recursive: true, force: true })
}

export function listBackups() {
  if (!fs.existsSync(BACKUP_DIR)) return []
  return fs
    .readdirSync(BACKUP_DIR)
    .filter((d) => fs.existsSync(path.join(BACKUP_DIR, d, 'manifest.json')))
    .map((d) => JSON.parse(fs.readFileSync(path.join(BACKUP_DIR, d, 'manifest.json'), 'utf8')))
    .sort((a, b) => (a.id < b.id ? 1 : -1))
}

// 恢复到某次修改之前的状态。恢复本身也会先备份当前文件，所以可以再撤回。
export function restoreBackup(id) {
  const dir = path.join(BACKUP_DIR, id)
  const mf = path.join(dir, 'manifest.json')
  if (!fs.existsSync(mf)) throw new AdminError(`没有编号为 ${id} 的备份`, { code: 'not_found', status: 404 })
  const manifest = JSON.parse(fs.readFileSync(mf, 'utf8'))
  const changes = manifest.files.map((f) => ({
    file: f.file,
    data: f.existed ? fs.readFileSync(path.join(dir, 'files', f.file)) : null,
  }))
  return { backup: commit(changes, `恢复到「${manifest.label}」之前`), restored: manifest, files: manifest.files.map((f) => f.file) }
}
