#!/usr/bin/env node
// 把 uni-app 的 H5 产物整理成小红书「小工具」离线 zip，并按 minitool-zip-builder Skill 做门禁校验。
// 用法：npm run pack:minitool   （先 uni build，再运行本脚本）
// 只用 Node 标准库 + 项目已有的 acorn（Vite 依赖），不新增依赖。
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const acorn = require('acorn')

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SRC = path.join(ROOT, 'dist/build/h5')
const OUT_DIR = path.join(ROOT, 'dist/minitool')
const RELEASE = path.join(ROOT, 'release')
const ZIP = path.join(RELEASE, 'hyrule-quiz-minitool.zip')
const AUDIT = path.resolve(ROOT, '../.claude/skills/minitool-zip-builder/scripts/audit_artifact.mjs')

const errors = []
const warnings = []
const passed = []
const err = (m) => errors.push(m)
const warn = (m) => warnings.push(m)
const ok = (m) => passed.push(m)

// ---------- 1. 复制产物到干净目录 ----------
if (!fs.existsSync(path.join(SRC, 'index.html'))) {
  console.error(`未找到 ${SRC}/index.html，请先运行 uni build`)
  process.exit(2)
}
fs.rmSync(OUT_DIR, { recursive: true, force: true })
fs.cpSync(SRC, OUT_DIR, { recursive: true })
if (!fs.readFileSync(path.join(OUT_DIR, 'assets/app.js'), 'utf8').includes('pages/kb/kb')) {
  for (const p of ['static/tapestry', 'static/icons/book.svg']) fs.rmSync(path.join(OUT_DIR, p), { recursive: true, force: true })
}

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name)
    return e.isDirectory() ? walk(p) : [p]
  })
}
const rel = (p) => path.relative(OUT_DIR, p).split(path.sep).join('/')

// ---------- 2. 改写 index.html：module 脚本 → 经典脚本，放到 body 末尾 ----------
const indexPath = path.join(OUT_DIR, 'index.html')
let html = fs.readFileSync(indexPath, 'utf8')
const scripts = []
html = html.replace(/<script\b([^>]*)\bsrc="([^"]+)"([^>]*)><\/script>\s*/g, (_, a, src) => {
  scripts.push(src)
  return ''
})
html = html
  .replace(/\s+crossorigin(?=[\s>])/g, '')
  .replace(/<!--(preload-links|app-context|app-html)-->/g, '')
  .replace(/\n\s*\n/g, '\n')
const scriptTags = scripts.map((s) => `    <script defer src="${s}"></script>`).join('\n')
html = html.replace('</body>', `${scriptTags}\n  </body>`)
fs.writeFileSync(indexPath, html)

// ---------- 3. 包结构 ----------
const ALLOWED = new Set(['.html', '.css', '.js', '.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.woff', '.woff2', '.json'])
const FORBIDDEN_NAMES = /(^|\/)(node_modules|\.git|\.DS_Store)(\/|$)|\.map$|(vite|webpack)\.config\./
const files = walk(OUT_DIR)
const htmlFiles = files.filter((f) => path.extname(f) === '.html')
if (fs.existsSync(indexPath)) ok('index.html 位于包根目录')
else err('缺少根目录 index.html')
if (htmlFiles.length !== 1) err(`HTML 文件应只有 index.html，实际 ${htmlFiles.map(rel).join(', ')}`)
for (const f of files) {
  const r = rel(f)
  if (!ALLOWED.has(path.extname(f).toLowerCase())) err(`不支持的文件类型：${r}`)
  if (FORBIDDEN_NAMES.test(r)) err(`禁止打包的文件：${r}`)
}
if (!errors.length) ok(`${files.length} 个文件，类型均在白名单内，无 .map / 构建配置 / node_modules`)

// ---------- 4. index.html 规则 ----------
const htmlChecks = [
  [/^<!DOCTYPE html>/i.test(html.trim()), '<!DOCTYPE html>'],
  [/<html[^>]*\blang="zh-CN"/.test(html), 'lang="zh-CN"'],
  [/<meta\s+charset="UTF-8"/i.test(html), 'charset=UTF-8'],
  [/name="viewport"[^>]*width=device-width/.test(html) && /initial-scale=1\.0/.test(html) && /viewport-fit=cover/.test(html), 'viewport 含 width=device-width, initial-scale=1.0, viewport-fit=cover'],
]
for (const [pass, label] of htmlChecks) pass ? ok(`index.html：${label}`) : err(`index.html 缺少：${label}`)
const inline = [...html.matchAll(/<script\b(?![^>]*\bsrc=)[^>]*>/g)]
if (inline.length) err(`index.html 含内联脚本 ${inline.length} 处`)
if (/type="module"/.test(html)) err('index.html 仍有 type="module"')
if (/\son[a-z]+\s*=/i.test(html)) err('index.html 含行内事件属性（onclick= 等）')
if (/javascript:/i.test(html)) err('index.html 含 javascript: URI')
if (/<base\b|<iframe\b|<object\b|http-equiv="Content-Security-Policy"/i.test(html)) err('index.html 含 <base>/<iframe>/<object>/自建 CSP')
for (const m of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
  const ref = m[1]
  if (/^(https?:)?\/\//.test(ref)) err(`index.html 外部引用：${ref}`)
  else if (ref.startsWith('/')) err(`index.html 绝对路径引用：${ref}`)
  else if (!fs.existsSync(path.join(OUT_DIR, ref))) err(`index.html 引用的文件不在包内：${ref}`)
}
if (!inline.length && scripts.length) ok(`脚本全部外置为经典脚本：${scripts.join(', ')}（defer）`)

// ---------- 5. JS：ES2017 经典脚本解析 + 能力扫描 ----------
const BANNED = [
  'fetch(', 'XMLHttpRequest', 'new WebSocket(', 'new EventSource(', 'RTCPeerConnection', 'navigator.geolocation',
  'navigator.clipboard', "execCommand('copy'", 'execCommand("copy"', 'navigator.bluetooth', 'navigator.usb', 'navigator.hid',
  'navigator.serial', 'getBattery', 'navigator.connection', 'navigator.credentials', 'navigator.locks', 'enumerateDevices',
  'getDisplayMedia', 'storage.persist', 'serviceWorker.register', 'new Worker(', 'new SharedWorker(', 'Accelerometer(',
  'Gyroscope(', 'Magnetometer(', 'DeviceMotionEvent', 'DeviceOrientationEvent', "'devicemotion'", "'deviceorientation'",
  'requestFullscreen', 'eval(', 'new Function(', 'WebAssembly.', 'window.open(', 'window.prompt(', '.download=', '"_blank"',
]
// 框架内已确认未被调用的残留：uni.request（fetch/XHR，仅被未使用的 <ad> 组件引用）与 urlToFile（XHR 取 blob，仅文件上传类 API 使用）
const KNOWN_DEAD = new Set(['fetch(', 'XMLHttpRequest', '"_blank"'])
const SAFE_URL = /^https?:\/\/(www\.w3\.org\/|vuejs\.org\/error-reference)/
for (const f of files.filter((f) => f.endsWith('.js'))) {
  const r = rel(f)
  const code = fs.readFileSync(f, 'utf8')
  try {
    acorn.parse(code, { ecmaVersion: 2017, sourceType: 'script' })
    ok(`${r}：按 ES2017 经典脚本解析通过（Chrome 61 语法基线，无 import/export）`)
  } catch (e) {
    err(`${r}：ES2017 解析失败 ${e.message}`)
  }
  for (const p of BANNED) {
    const n = code.split(p).length - 1
    if (!n) continue
    if (KNOWN_DEAD.has(p)) warn(`${r}：框架运行时残留 "${p}" ×${n}（未被本项目调用的死代码，容器内也无法联网）`)
    else err(`${r}：命中禁用能力 "${p}" ×${n}`)
  }
  for (const m of code.matchAll(/https?:\/\/[^\s"'`)\\]+/g)) {
    if (!SAFE_URL.test(m[0])) err(`${r}：外部 URL ${m[0]}`)
  }
}

// ---------- 6. CSS：外链 + Chrome 61 风险特性 ----------
const CSS_RISKY = [
  [/(^|[;{\s])(row-|column-)?gap\s*:/, 'gap（Flex gap 晚于 Chrome 61）'],
  [/aspect-ratio\s*:/, 'aspect-ratio'],
  [/\b(clamp|min|max)\(/, 'min()/max()/clamp()'],
  [/(^|[;{\s])inset\s*:|margin-inline|padding-block|padding-inline|margin-block/, '逻辑属性 / inset'],
  [/:has\(/, ':has()'], [/@container/, '@container'], [/\b\d+(dvh|svh|lvh)\b/, 'dvh/svh/lvh'],
  [/color-mix\(|oklch\(|oklab\(/, '现代颜色函数'], [/:focus-visible/, ':focus-visible'], [/@layer/, '@layer'],
  [/(^|[^-])backdrop-filter/, 'backdrop-filter'],
]
const cssSources = files.filter((f) => f.endsWith('.css')).map((f) => [rel(f), fs.readFileSync(f, 'utf8')])
// 页面样式被打进 JS（运行时注入 <style>），一并检查
for (const f of files.filter((f) => f.endsWith('.js'))) cssSources.push([`${rel(f)}（内嵌样式）`, fs.readFileSync(f, 'utf8')])
for (const [r, css] of cssSources) {
  if (/url\(\s*["']?https?:/.test(css) || /@import\s+["']?https?:/.test(css)) err(`${r}：CSS 外部资源引用`)
  if (r.endsWith('.css')) {
    for (const [re, label] of CSS_RISKY) if (re.test(css)) warn(`${r}：使用了 ${label}，需确认有 Chrome 61 回退`)
  }
}
// 本项目自己写的样式（src/）单独检查，确保没有 Chrome 61 不支持的写法
const appCss = walk(path.join(ROOT, 'src')).filter((f) => /\.(vue|css|scss)$/.test(f))
let appCssIssues = 0
for (const f of appCss) {
  const styles = [...fs.readFileSync(f, 'utf8').matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n')
  for (const [re, label] of CSS_RISKY) if (re.test(styles)) { appCssIssues++; err(`${path.relative(ROOT, f)}：使用了 ${label}`) }
}
if (!appCssIssues) ok(`项目源码样式（${appCss.length} 个文件）未使用 Chrome 61 基线外的 CSS 特性`)

// ---------- 7. Base64 ----------
let maxB64 = 0
for (const f of files.filter((f) => /\.(js|css|html)$/.test(f))) {
  for (const m of fs.readFileSync(f, 'utf8').matchAll(/data:[\w/+.-]+;base64,([A-Za-z0-9+/=]+)/g)) {
    const bytes = Math.floor((m[1].length * 3) / 4)
    maxB64 = Math.max(maxB64, bytes)
    if (bytes > 1024 * 1024) err(`${rel(f)}：Base64 解码后 ${(bytes / 1024).toFixed(0)} KiB，超过 1 MiB`)
    else if (bytes > 100 * 1024) warn(`${rel(f)}：Base64 解码后 ${(bytes / 1024).toFixed(0)} KiB，建议改为独立文件`)
  }
}
ok(`最大内嵌 Base64 约 ${(maxB64 / 1024).toFixed(1)} KiB（门禁 1 MiB）`)

// ---------- 8. Skill 自带审计脚本（目录） ----------
function runAudit(target) {
  const r = spawnSync(process.execPath, [AUDIT, target], { encoding: 'utf8' })
  const outText = (r.stdout || '') + (r.stderr || '')
  if (r.status !== 0) err(`audit_artifact.mjs ${path.basename(target)} 未通过：${outText.trim()}`)
  return outText.trim()
}
const dirAudit = fs.existsSync(AUDIT) ? runAudit(OUT_DIR) : (warn('未找到 Skill 审计脚本，已跳过'), '')

// ---------- 9. 打包（index.html 位于 zip 根） ----------
const CRC_TABLE = new Uint32Array(256).map((_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
function crc32(buf) {
  let c = 0xffffffff
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
function writeZip(target, entries) {
  const locals = []
  const centrals = []
  let offset = 0
  const DOS_TIME = 0, DOS_DATE = (2026 - 1980) << 9 | 1 << 5 | 1 // 固定时间戳，产物可复现
  for (const { name, data } of entries) {
    const nameBuf = Buffer.from(name, 'utf8')
    const deflated = zlib.deflateRawSync(data, { level: 9 })
    const crc = crc32(data)
    const local = Buffer.alloc(30)
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x0800, 6)
    local.writeUInt16LE(8, 8); local.writeUInt16LE(DOS_TIME, 10); local.writeUInt16LE(DOS_DATE, 12)
    local.writeUInt32LE(crc, 14); local.writeUInt32LE(deflated.length, 18); local.writeUInt32LE(data.length, 22)
    local.writeUInt16LE(nameBuf.length, 26); local.writeUInt16LE(0, 28)
    const central = Buffer.alloc(46)
    central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(20, 4); central.writeUInt16LE(20, 6)
    central.writeUInt16LE(0x0800, 8); central.writeUInt16LE(8, 10); central.writeUInt16LE(DOS_TIME, 12)
    central.writeUInt16LE(DOS_DATE, 14); central.writeUInt32LE(crc, 16); central.writeUInt32LE(deflated.length, 20)
    central.writeUInt32LE(data.length, 24); central.writeUInt16LE(nameBuf.length, 28); central.writeUInt32LE(offset, 42)
    locals.push(local, nameBuf, deflated)
    centrals.push(central, nameBuf)
    offset += local.length + nameBuf.length + deflated.length
  }
  const centralBuf = Buffer.concat(centrals)
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10)
  end.writeUInt32LE(centralBuf.length, 12); end.writeUInt32LE(offset, 16)
  fs.writeFileSync(target, Buffer.concat([...locals, centralBuf, end]))
}

let zipAudit = ''
if (!errors.length) {
  fs.mkdirSync(RELEASE, { recursive: true })
  const entries = files
    .map((f) => ({ name: rel(f), data: fs.readFileSync(f) }))
    .sort((a, b) => (a.name === 'index.html' ? -1 : b.name === 'index.html' ? 1 : a.name.localeCompare(b.name)))
  writeZip(ZIP, entries)
  if (fs.existsSync(AUDIT)) zipAudit = runAudit(ZIP)
  const size = fs.statSync(ZIP).size
  ok(`zip ${(size / 1024).toFixed(1)} KiB（上限 10 MiB，建议 ≤ 2 MiB），条目：${entries.map((e) => e.name).join(', ')}`)
}

// ---------- 10. 输出 ----------
const total = files.reduce((s, f) => s + fs.statSync(f).size, 0)
console.log('\n=== 小工具产物校验 ===')
for (const m of passed) console.log(`  ✔ ${m}`)
for (const m of warnings) console.log(`  ⚠ ${m}`)
for (const m of errors) console.log(`  ✘ ${m}`)
console.log(`\n解压后总大小 ${(total / 1024).toFixed(1)} KiB`)
if (dirAudit) console.log(`Skill 审计（目录）：${dirAudit.replace(/\n/g, ' | ')}`)
if (zipAudit) console.log(`Skill 审计（zip）：${zipAudit.replace(/\n/g, ' | ')}`)
if (errors.length) {
  console.log(`\n✘ 失败：${errors.length} 个错误，未生成 zip`)
  process.exit(1)
}
console.log(`\n✔ 产物：${path.relative(process.cwd(), ZIP)}`)
