#!/usr/bin/env node
// 把抖音版 H5 产物整理成「互动空间」离线 zip，并按平台规则检查。用法：npm run pack:douyin
// 规则来源：https://vcreate.douyin.com/pet/wiki/mntz08vs/ 下的创作指引 / 准入标准 / 审核规范 / 常见问题
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'

const acorn = createRequire(import.meta.url)('acorn')
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SRC = path.join(ROOT, 'dist/build/h5-douyin')
const OUT = path.join(ROOT, 'dist/douyin')
const ZIP = path.join(ROOT, 'release/douyin-quiz.zip')
const LIMIT = 8 * 1024 * 1024

const errors = []
const notes = []
if (!fs.existsSync(path.join(SRC, 'index.html'))) {
  console.error(`未找到 ${SRC}/index.html，请先运行 uni build -p h5-douyin`)
  process.exit(2)
}

// 1. 复制：只带代码里真正用到的静态图（官方图、角色图、三角力量等都不会进包）
fs.mkdirSync(OUT, { recursive: true })
for (const n of fs.readdirSync(OUT)) fs.rmSync(path.join(OUT, n), { recursive: true, force: true }) // 只清内容，目录可能正被预览服务占用
fs.cpSync(SRC, OUT, { recursive: true })
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  const p = path.join(dir, e.name)
  return e.isDirectory() ? walk(p) : [p]
})
const rel = (p) => path.relative(OUT, p).split(path.sep).join('/')
const KEEP = new Set(['leaf', 'heart', 'heart-broken', 'heart-cur', 'heart-empty', 'sparkle', 'clock'].map((n) => `static/icons/${n}.svg`))
for (const f of walk(OUT)) if (rel(f).startsWith('static/') && !KEEP.has(rel(f))) fs.rmSync(f)
const prune = (dir) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) if (e.isDirectory()) prune(path.join(dir, e.name))
  if (!fs.readdirSync(dir).length) fs.rmdirSync(dir)
}
prune(OUT)

// 2. index.html：module 脚本 → 经典脚本
const indexPath = path.join(OUT, 'index.html')
let html = fs.readFileSync(indexPath, 'utf8')
const scripts = []
html = html
  .replace(/<script\b[^>]*\bsrc="([^"]+)"[^>]*><\/script>\s*/g, (_, src) => (scripts.push(src), ''))
  .replace(/\s+crossorigin(?=[\s>])/g, '')
  .replace(/<!--(preload-links|app-context|app-html)-->/g, '')
  .replace(/\n\s*\n/g, '\n')
  .replace('<title>海拉鲁知识检定</title>', '<title>海拉鲁每日测验</title>')
  .replace('</body>', scripts.map((s) => `  <script defer src="${s}"></script>\n  `).join('') + '</body>')
fs.writeFileSync(indexPath, html)

// 3. 检查
const files = walk(OUT)
const js = files.filter((f) => f.endsWith('.js')).map((f) => fs.readFileSync(f, 'utf8')).join('\n')
const css = files.filter((f) => f.endsWith('.css')).map((f) => fs.readFileSync(f, 'utf8')).join('\n')
const all = html + js + css
for (const f of files) if (!/\.(html|css|js|svg)$/.test(f)) errors.push(`不该有的文件：${rel(f)}`)
for (const m of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
  if (/^(https?:)?\/\//.test(m[1])) errors.push(`index.html 外链：${m[1]}`)
  else if (!fs.existsSync(path.join(OUT, m[1]))) errors.push(`index.html 引用缺失：${m[1]}`)
}
for (const m of js.matchAll(/\.?\/?static\/[\w./-]+\.(?:svg|png|jpg)/g)) {
  if (!KEEP.has(m[0].replace(/^\.?\//, ''))) errors.push(`代码引用了没打包的图片：${m[0]}`)
}
try { acorn.parse(js, { ecmaVersion: 2017, sourceType: 'script' }) } catch (e) { errors.push(`JS 解析失败：${e.message}`) }
const NET = ['XMLHttpRequest', 'fetch(', 'WebSocket', 'EventSource', 'sendBeacon', '<iframe', '"iframe"', 'window.location', 'window.open', 'importScripts', 'new Worker(', 'eval(', 'new Function(', '@import']
for (const p of NET) if (all.includes(p)) errors.push(`命中禁用能力：${p}`)
const SAFE = /^https?:\/\/(www\.w3\.org\/|vuejs\.org\/error-reference)/
for (const m of all.matchAll(/https?:\/\/[^\s"'`)\\]+/g)) if (!SAFE.test(m[0])) errors.push(`外部 URL：${m[0]}`)
for (const w of ['游戏', '小红书', '笔记', '海拉鲁知识检定', '三角力量，开始', '排行榜', 'xhs', 'miniTool', 'postNote']) {
  if (all.includes(w)) errors.push(`不该出现的文字：${w}`)
}
for (const w of ['海拉鲁', '林克', '塞尔达', '任天堂']) notes.push(`题目 / 声明中仍有「${w}」 ${all.split(w).length - 1} 处`)

// 4. zip（index.html 在根目录，固定时间戳）
const CRC = new Uint32Array(256).map((_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
const crc32 = (buf) => {
  let c = 0xffffffff
  for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
function zip(entries) {
  const locals = [], centrals = []
  let offset = 0
  const DATE = ((2026 - 1980) << 9) | (1 << 5) | 1
  for (const { name, data } of entries) {
    const nb = Buffer.from(name), z = zlib.deflateRawSync(data, { level: 9 }), crc = crc32(data)
    const l = Buffer.alloc(30), c = Buffer.alloc(46)
    l.writeUInt32LE(0x04034b50, 0); l.writeUInt16LE(20, 4); l.writeUInt16LE(0x0800, 6); l.writeUInt16LE(8, 8); l.writeUInt16LE(DATE, 12)
    l.writeUInt32LE(crc, 14); l.writeUInt32LE(z.length, 18); l.writeUInt32LE(data.length, 22); l.writeUInt16LE(nb.length, 26)
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x0800, 8); c.writeUInt16LE(8, 10); c.writeUInt16LE(DATE, 14)
    c.writeUInt32LE(crc, 16); c.writeUInt32LE(z.length, 20); c.writeUInt32LE(data.length, 24); c.writeUInt16LE(nb.length, 28); c.writeUInt32LE(offset, 42)
    locals.push(l, nb, z); centrals.push(c, nb)
    offset += 30 + nb.length + z.length
  }
  const cb = Buffer.concat(centrals), e = Buffer.alloc(22)
  e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(entries.length, 8); e.writeUInt16LE(entries.length, 10); e.writeUInt32LE(cb.length, 12); e.writeUInt32LE(offset, 16)
  return Buffer.concat([...locals, cb, e])
}
const buf = zip(files.map((f) => ({ name: rel(f), data: fs.readFileSync(f) })).sort((a, b) => (a.name === 'index.html' ? -1 : b.name === 'index.html' ? 1 : a.name < b.name ? -1 : 1)))
if (buf.length > LIMIT) errors.push(`zip ${buf.length} 字节，超过 8 MB`)

for (const n of notes) console.log('  ·', n)
for (const e of new Set(errors)) console.log('  ✘', e)
if (errors.length) {
  console.log('\n✘ 没有生成 zip')
  process.exit(1)
}
fs.writeFileSync(ZIP, buf)
console.log(`✔ ${path.relative(ROOT, ZIP)}：${(buf.length / 1024).toFixed(1)} KiB（上限 8 MB），${files.length} 个文件：${files.map(rel).join(', ')}`)
