// 数据管理子系统 · 网页版服务端
//
//   npm run admin:web          启动并打开浏览器
//   npm run admin -- serve --port 5190
//
// 只监听 127.0.0.1（本机），每次启动生成一个随机口令，写在打印出来的网址里；
// 所有 /api 请求都要带这个口令，其他网站的页面无法替你调用接口。
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { spawn } from 'node:child_process'
import * as ops from './core/ops.mjs'
import { AdminError, ROOT, abs, ASSET_DIRS } from './core/files.mjs'
import { parseCsv, toCsv } from './core/csv.mjs'
import { loadConfig } from './core/config.mjs'

const WEB = path.join(ROOT, 'admin', 'web')
const MAX_BODY = 12 * 1024 * 1024
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json' }

// ---------- 后台任务（打包等耗时命令） ----------
const jobs = new Map()
let jobSeq = 0
function startJob(kind) {
  const cmds = {
    pack: ['npm', ['run', 'pack:minitool']],
    catalog: [process.execPath, ['--no-warnings', 'scripts/catalog.mjs']],
  }
  if (!cmds[kind]) throw new AdminError(`未知任务 ${kind}`)
  for (const j of jobs.values()) if (j.kind === kind && j.status === 'running') return j
  const job = { id: String(++jobSeq), kind, status: 'running', lines: [], code: null, started: Date.now(), ended: null }
  jobs.set(job.id, job)
  const [cmd, args] = cmds[kind]
  const child = spawn(cmd, args, { cwd: ROOT, shell: cmd === 'npm' && process.platform === 'win32', windowsHide: true })
  const push = (buf) => { for (const l of buf.toString('utf8').split(/\r?\n/)) if (l.trim()) job.lines.push(l) }
  child.stdout.on('data', push)
  child.stderr.on('data', push)
  child.on('close', (code) => { job.code = code; job.status = code === 0 ? 'done' : 'failed'; job.ended = Date.now() })
  child.on('error', (err) => { job.lines.push(String(err)); job.status = 'failed'; job.ended = Date.now() })
  return job
}

// ---------- 工具 ----------
function send(res, status, body, type = 'application/json; charset=utf-8', extra = {}) {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...extra })
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body))
}
const ok = (res, data) => send(res, 200, { ok: true, data })
function err(res, e) {
  const a = e instanceof AdminError ? e : new AdminError(e.message, { code: 'internal', status: 500 })
  if (a.code === 'internal') console.error(e)
  send(res, a.status || 400, { ok: false, error: { code: a.code, message: a.message, errors: a.errors, warnings: a.warnings } })
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    req.on('data', (c) => {
      size += c.length
      if (size > MAX_BODY) { reject(new AdminError('请求太大（上限 12 MiB）', { status: 413 })); req.destroy() } else chunks.push(c)
    })
    req.on('end', () => {
      if (!size) return resolve({})
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))) } catch { reject(new AdminError('请求内容不是合法的 JSON')) }
    })
    req.on('error', reject)
  })
}

// data:image/png;base64,xxxx → Buffer
function decodeData(s, what = '图片') {
  if (typeof s !== 'string' || !s) throw new AdminError(`缺少${what}`)
  const m = /^data:[^;,]*(;base64)?,(.*)$/s.exec(s)
  if (!m) return Buffer.from(s, 'base64')
  return m[1] ? Buffer.from(m[2], 'base64') : Buffer.from(decodeURIComponent(m[2]), 'utf8')
}

function serveFile(res, file) {
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) return send(res, 404, 'not found', 'text/plain')
  send(res, 200, fs.readFileSync(file), TYPES[path.extname(file)] || 'application/octet-stream')
}

// ---------- 路由 ----------
// [方法, 路径正则, 处理函数(params, body, query)]
const routes = [
  ['GET', /^\/api\/state$/, () => ops.getState()],
  ['GET', /^\/api\/check$/, () => ops.check()],

  ['POST', /^\/api\/questions$/, (_, b) => ops.addQuestion(b.question, { rev: b.rev, dryRun: b.dryRun })],
  ['PUT', /^\/api\/questions\/([\w-]+)$/, ([id], b) => ops.updateQuestion(id, b.question, { rev: b.rev, dryRun: b.dryRun })],
  ['DELETE', /^\/api\/questions\/([\w-]+)$/, ([id], b) => ops.removeQuestion(id, { rev: b.rev })],
  ['POST', /^\/api\/questions\/import$/, (_, b) => {
    const items = b.format === 'csv' ? parseCsv(b.text) : (typeof b.text === 'string' ? JSON.parse(b.text.replace(/^﻿/, '')) : b.items)
    return ops.importQuestions(Array.isArray(items) ? items : [items], { mode: b.mode, dryRun: b.dryRun, rev: b.rev })
  }],

  ['POST', /^\/api\/sets$/, (_, b) => ops.addSet(b.id, b.set || {}, { rev: b.rev })],
  ['PUT', /^\/api\/sets\/(\w+)$/, ([id], b) => ops.updateSet(id, b.set || {}, { rev: b.rev })],
  ['DELETE', /^\/api\/sets\/(\w+)$/, ([id], b) => ops.removeSet(id, { moveTo: b.moveTo, rev: b.rev })],

  ['POST', /^\/api\/cast$/, (_, b) => ops.addCast(b.cast || {}, decodeData(b.image), { mode: b.mode, rev: b.rev })],
  ['PUT', /^\/api\/cast\/(\w+)$/, ([id], b) => ops.updateCast(id, b.cast || {}, { rev: b.rev })],
  ['POST', /^\/api\/cast\/(\w+)\/image$/, ([id], b) => ops.setCastImage(id, decodeData(b.image), { mode: b.mode, rev: b.rev })],
  ['DELETE', /^\/api\/cast\/(\w+)$/, ([id], b) => ops.removeCast(id, { rev: b.rev })],

  ['PUT', /^\/api\/personas\/(\w+)$/, ([id], b) => ops.updatePersona(id, b.persona || {}, { rev: b.rev })],
  ['POST', /^\/api\/personas\/(\w+)\/image$/, ([id], b) => ops.setPersonaImage(id, decodeData(b.image), { mode: b.mode, rev: b.rev })],
  ['DELETE', /^\/api\/personas\/(\w+)\/image$/, ([id], b) => ops.removePersonaImage(id, { rev: b.rev })],

  ['POST', /^\/api\/icons\/([\w-]+)$/, ([name], b) => ops.setIcon(name, decodeData(b.svg, 'SVG').toString('utf8'), { game: b.game, note: b.note, rev: b.rev })],
  ['DELETE', /^\/api\/icons\/([\w-]+)$/, ([name], b) => ops.removeIcon(name, { rev: b.rev })],

  ['PUT', /^\/api\/registry\/(\w+)\/([\w-]+)$/, ([kind, id], b) => ops.updateRegistry(kind, id, b.entry || {}, { rev: b.rev })],

  ['GET', /^\/api\/backups$/, () => ops.backups()],
  ['POST', /^\/api\/backups\/([\w-]+)\/restore$/, ([id], b) => ops.restore(id, { rev: b.rev })],

  ['POST', /^\/api\/jobs$/, (_, b) => startJob(b.kind)],
  ['GET', /^\/api\/jobs\/(\d+)$/, ([id], _, q) => {
    const j = jobs.get(id)
    if (!j) throw new AdminError('任务不存在', { status: 404, code: 'not_found' })
    const since = Number(q.get('since') || 0)
    return { ...j, lines: j.lines.slice(since), total: j.lines.length }
  }],
]

export function startServer({ port, open = false } = {}) {
  const cfg = loadConfig()
  port = port || Number(process.env.ZQ_ADMIN_PORT) || cfg.port
  const token = crypto.randomBytes(16).toString('hex')
  const allowedHosts = new Set([`127.0.0.1:${port}`, `localhost:${port}`])

  const server = http.createServer(async (req, res) => {
    // 防 DNS rebinding：只认本机地址
    if (!allowedHosts.has(req.headers.host)) return send(res, 403, 'forbidden host', 'text/plain')
    const url = new URL(req.url, `http://${req.headers.host}`)
    const p = decodeURIComponent(url.pathname)
    try {
      if (p.startsWith('/api/')) {
        const t = req.headers['x-admin-token'] || ''
        if (t.length !== token.length || !crypto.timingSafeEqual(Buffer.from(t), Buffer.from(token))) {
          return send(res, 401, { ok: false, error: { code: 'unauthorized', message: '口令无效：请使用启动时终端里打印的完整网址打开页面（服务重启后口令会变）' } })
        }
        if (p === '/api/questions/export') {
          const list = await ops.listQuestions({ game: url.searchParams.get('game') || undefined, set: url.searchParams.get('set') || undefined })
          if (url.searchParams.get('format') === 'csv') return send(res, 200, toCsv(list), 'text/csv; charset=utf-8', { 'Content-Disposition': 'attachment; filename="questions.csv"' })
          return send(res, 200, JSON.stringify(list, null, 2), 'application/json; charset=utf-8', { 'Content-Disposition': 'attachment; filename="questions.json"' })
        }
        for (const [method, re, fn] of routes) {
          const m = re.exec(p)
          if (!m || method !== req.method) continue
          const body = req.method === 'GET' ? {} : await readBody(req)
          return ok(res, await fn(m.slice(1), body, url.searchParams))
        }
        return send(res, 404, { ok: false, error: { code: 'not_found', message: `没有这个接口：${req.method} ${p}` } })
      }
      // 素材预览：/media/chars/x.png、/media/cast/x.png、/media/icons/x.svg
      const media = /^\/media\/(chars|cast|icons)\/([\w-]+\.(png|svg))$/.exec(p)
      if (media) return serveFile(res, path.join(abs(ASSET_DIRS[media[1]]), media[2]))
      if (p === '/' || p === '/index.html') return serveFile(res, path.join(WEB, 'index.html'))
      const asset = /^\/([\w-]+\.(js|css))$/.exec(p)
      if (asset) return serveFile(res, path.join(WEB, asset[1]))
      send(res, 404, 'not found', 'text/plain')
    } catch (e) {
      err(res, e)
    }
  })

  server.on('error', (e) => {
    if (e.code === 'EADDRINUSE') console.error(`✘ 端口 ${port} 被占用，换一个：npm run admin -- serve --port ${port + 1}`)
    else console.error(e)
    process.exit(1)
  })

  server.listen(port, '127.0.0.1', () => {
    const link = `http://127.0.0.1:${port}/#token=${token}`
    console.log('海拉鲁知识检定 · 数据管理（网页版）')
    console.log(`  打开：${link}`)
    console.log('  只能在本机访问；关闭这个窗口（Ctrl+C）即停止服务')
    if (open) {
      const cmd = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', link]] : process.platform === 'darwin' ? ['open', [link]] : ['xdg-open', [link]]
      spawn(cmd[0], cmd[1], { stdio: 'ignore', detached: true, windowsHide: true }).unref()
    }
  })
  return server
}
