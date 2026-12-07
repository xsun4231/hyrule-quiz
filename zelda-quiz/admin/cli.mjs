#!/usr/bin/env node
// 数据管理子系统 · 命令行入口
//   npm run admin -- <命令> [参数]      （注意 npm 需要 -- 把参数传过来）
//   node --no-warnings admin/cli.mjs <命令> [参数]
// 完整说明见 docs/admin/命令行参考.md，或运行 `npm run admin -- help`
import fs from 'node:fs'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { parseArgs } from 'node:util'
import * as ops from './core/ops.mjs'
import { AdminError, ROOT } from './core/files.mjs'
import { parseCsv, toCsv } from './core/csv.mjs'
import { REGISTRY_KINDS } from './core/model.mjs'

const HELP = `
海拉鲁知识检定 · 数据管理（命令行）

用法：npm run admin -- <命令> [参数]

总览
  status                         数据概况 + 校验结果
  check                          只做校验（有错误时退出码 1，可放进 CI）
  serve [--port 5190] [--open]   启动网页版

题目  q
  q list [--game oot] [--set works] [--search 关键字] [--placeholder]
  q show <id>
  q add --game <作品> --set <题组> --q "题干" --opt A --opt B [--opt C --opt D]
        [--answer 1] [--evil 3] [--silly 4] [--explain "解析"] [--id 自定] [--dry-run]
  q edit <id> [与 add 相同的参数，只改给出的部分；--explain "" 删除解析；--clear-vibe]
  q rm <id> --yes
  q import <文件.json|文件.csv> [--mode add|upsert] [--dry-run]
  q export [--game ..] [--set ..] [--format json|csv] [--out 文件]

题组  set
  set list
  set add <id> --name "名称" [--desc "简介"] [--game series] [--note "备注"]
  set edit <id> [--name ..] [--desc ..] [--game ..] [--note ..]
  set rm <id> [--move-to <另一个题组>] --yes

作品角色头像  cast
  cast list [--game ..]
  cast add <id> --game <作品> --name "中文名" --image <图片> [--mode auto|keep|fit|pad|cutout]
  cast edit <id> [--game ..] [--name ..]
  cast image <id> <图片> [--mode ..]
  cast rm <id> --yes

评价角色  persona（12 个结果角色，只能改文案和形象图）
  persona list
  persona edit <id> [--who ..] [--title ..] [--line ..] [--glyph 字] [--color #RRGGBB]
  persona image <id> <图片> [--mode ..]
  persona rm-image <id> --yes

图标  icon
  icon list
  icon set <名字> <文件.svg> [--game ..] [--note ..]
  icon rm <名字> --yes

素材登记  reg（作品归属 / 备注；类别：${Object.keys(REGISTRY_KINDS).join(' / ')}）
  reg list [类别]
  reg edit <类别> <id> [--game ..] [--also oot,ww] [--note ..]

维护
  backup list                    最近的修改记录（每次写入前自动备份，保留 50 份）
  backup restore <备份编号> --yes 恢复到那次修改之前
  format                         按统一格式重写所有数据区块（内容不变）
  catalog                        重新生成 docs/素材归类.md
  pack                           打包小工具 zip（npm run pack:minitool）

通用参数
  --json      以 JSON 输出（{ ok, data, error }），方便脚本处理
  --dry-run   只校验、显示结果，不写入（add / edit / import 支持）

约定：命令行和 CSV 里的选项序号从 1 开始（--answer 1 = 第一个选项）；
      JSON 文件和源码里的 answer / vibe 下标从 0 开始。
`

const FLAGS = {
  json: { type: 'boolean' },
  'dry-run': { type: 'boolean' },
  yes: { type: 'boolean', short: 'y' },
  help: { type: 'boolean', short: 'h' },
  open: { type: 'boolean' },
  placeholder: { type: 'boolean' },
  'clear-vibe': { type: 'boolean' },
  port: { type: 'string' },
  game: { type: 'string' },
  set: { type: 'string' },
  search: { type: 'string' },
  q: { type: 'string' },
  opt: { type: 'string', multiple: true },
  answer: { type: 'string' },
  evil: { type: 'string', multiple: true },
  silly: { type: 'string', multiple: true },
  explain: { type: 'string' },
  id: { type: 'string' },
  mode: { type: 'string' },
  format: { type: 'string' },
  out: { type: 'string' },
  name: { type: 'string' },
  desc: { type: 'string' },
  note: { type: 'string' },
  'move-to': { type: 'string' },
  image: { type: 'string' },
  who: { type: 'string' },
  title: { type: 'string' },
  line: { type: 'string' },
  glyph: { type: 'string' },
  color: { type: 'string' },
  also: { type: 'string' },
}

let opts
let pos
try {
  const parsed = parseArgs({ args: process.argv.slice(2), options: FLAGS, allowPositionals: true, strict: true })
  opts = parsed.values
  pos = parsed.positionals
} catch (err) {
  fail(new AdminError(`${err.message}\n运行 npm run admin -- help 查看用法`, { code: 'bad_args' }))
}
const JSON_OUT = !!opts.json

function out(data, human) {
  if (JSON_OUT) console.log(JSON.stringify({ ok: true, data }, null, 2))
  else if (human) human(data)
}

function fail(err) {
  const e = err instanceof AdminError ? err : new AdminError(err.message, { code: 'internal', status: 500 })
  if (opts && opts.json) {
    console.log(JSON.stringify({ ok: false, error: { code: e.code, message: e.message, errors: e.errors, warnings: e.warnings } }, null, 2))
  } else {
    console.error(`✘ ${e.message}`)
    for (const x of e.errors || []) console.error(`  ✘ ${x}`)
    if (e.code === 'internal' && err.stack) console.error(err.stack)
  }
  process.exit(1)
}

function need(v, what) {
  if (v === undefined || v === '') throw new AdminError(`缺少 ${what}（运行 npm run admin -- help 查看用法）`, { code: 'bad_args' })
  return v
}
function confirmed(what) {
  if (!opts.yes) throw new AdminError(`${what}需要确认，请在命令末尾加 --yes`, { code: 'needs_confirm' })
}

function printWrite(r, verb = '已保存') {
  if (r.dryRun) {
    console.log('（--dry-run：只校验，没有写入）')
    for (const e of r.errors || []) console.log(`  ✘ ${e}`)
    console.log(r.errors && r.errors.length ? `✘ 有 ${r.errors.length} 个错误，正式执行会被拒绝` : '✔ 校验通过，去掉 --dry-run 即可写入')
    return
  }
  console.log(`✔ ${verb}：${(r.files || []).join('、') || '（无文件变化）'}`)
  if (r.backup) console.log(`  备份编号 ${r.backup}（撤销：npm run admin -- backup restore ${r.backup} --yes）`)
  for (const w of r.warnings || []) console.log(`  ⚠ ${w}`)
}

function printQuestion(q) {
  console.log(`${q.id}  [${q.game} / ${q.set}]${q.placeholder ? '  （占位）' : ''}`)
  console.log(`  ${q.q}`)
  q.options.forEach((o, i) => {
    const mark = i === q.answer ? '✔' : ' '
    const v = q.vibe && q.vibe[i] ? `  (${q.vibe[i]})` : ''
    console.log(`  ${mark} ${i + 1}. ${o}${v}`)
  })
  if (q.explain) console.log(`  解析：${q.explain}`)
}

// 命令行参数 → 题目字段（选项序号从 1 开始）
function questionFromFlags() {
  const q = {}
  for (const k of ['game', 'set', 'q', 'id', 'explain']) if (opts[k] !== undefined) q[k] = opts[k]
  if (opts.opt) q.options = opts.opt
  if (opts.answer !== undefined) q.answer = Number(opts.answer) - 1
  if (opts.evil || opts.silly || opts['clear-vibe']) {
    q.vibe = {}
    for (const i of opts.evil || []) q.vibe[Number(i) - 1] = 'evil'
    for (const i of opts.silly || []) q.vibe[Number(i) - 1] = 'silly'
  }
  return q
}

function readFile(p) {
  const f = path.resolve(process.cwd(), p)
  if (!fs.existsSync(f)) throw new AdminError(`找不到文件 ${p}`, { code: 'not_found' })
  return fs.readFileSync(f)
}

function runChild(cmd, args) {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, { cwd: ROOT, stdio: 'inherit', shell: cmd === 'npm' && process.platform === 'win32' })
    child.on('close', (code) => resolve(code))
  })
}

async function main() {
  const [group, action, a1, a2] = pos
  if (!group || group === 'help' || opts.help) return console.log(HELP)
  const dryRun = !!opts['dry-run']

  switch (group) {
    case 'status': {
      const s = await ops.getState()
      return out({ rev: s.rev, questions: s.questions.length, sets: Object.keys(s.sets).length, cast: s.cast.length, personas: Object.keys(s.personas).length, icons: s.files.icons.length, python: s.python, check: s.check }, (d) => {
        console.log(`题目 ${d.questions} 道 · 题组 ${d.sets} 个 · 作品角色 ${d.cast} 个 · 评价角色 ${d.personas} 个 · 图标 ${d.icons} 个`)
        const byGame = {}
        for (const q of s.questions) byGame[q.game] = (byGame[q.game] || 0) + 1
        console.log('按作品：' + [s.seriesInfo, ...s.games].map((g) => `${g.zh} ${byGame[g.id] || 0}`).join(' · '))
        console.log('按题组：' + Object.entries(s.sets).map(([id, x]) => `${x.name}(${id}) ${s.questions.filter((q) => q.set === id).length}`).join(' · '))
        console.log(`图片处理：${d.python.available ? `可用（${d.python.exe}${d.python.cutout ? '，支持白底抠图' : '，不支持白底抠图'}）` : '不可用，只能上传已处理好的 PNG'}`)
        for (const w of d.check.warnings) console.log(`  ⚠ ${w}`)
        for (const e of d.check.errors) console.log(`  ✘ ${e}`)
        console.log(d.check.errors.length ? `✘ ${d.check.errors.length} 个错误` : '✔ 校验通过')
      })
    }
    case 'check': {
      const r = await ops.check()
      if (JSON_OUT) console.log(JSON.stringify({ ok: !r.errors.length, data: r }, null, 2))
      else {
        for (const w of r.warnings) console.log(`  ⚠ ${w}`)
        for (const e of r.errors) console.log(`  ✘ ${e}`)
        console.log(r.errors.length ? `✘ 校验失败：${r.errors.length} 个错误` : `✔ 校验通过（${r.warnings.length} 条提示）`)
      }
      if (r.errors.length) process.exit(1)
      return
    }
    case 'serve': {
      const { startServer } = await import('./server.mjs')
      return startServer({ port: opts.port ? Number(opts.port) : undefined, open: !!opts.open })
    }

    case 'q': {
      switch (action) {
        case 'list': {
          const list = await ops.listQuestions({ game: opts.game, set: opts.set, search: opts.search, placeholder: opts.placeholder ? true : undefined })
          return out(list, (l) => {
            for (const q of l) console.log(`${q.id.padEnd(8)} ${q.game.padEnd(6)} ${q.set.padEnd(8)} ${q.q}`)
            console.log(`共 ${l.length} 道`)
          })
        }
        case 'show': return out(await ops.getQuestion(need(a1, '题目 id')), printQuestion)
        case 'add': {
          const q = questionFromFlags()
          if (q.answer === undefined) q.answer = 0
          need(q.game, '--game'); need(q.set, '--set'); need(q.q, '--q'); need(q.options, '--opt（至少两个）')
          const r = await ops.addQuestion(q, { dryRun })
          return out(r, (x) => { printQuestion(x.question); printWrite(x, `已新增 ${x.question.id}`) })
        }
        case 'edit': {
          const r = await ops.updateQuestion(need(a1, '题目 id'), questionFromFlags(), { dryRun })
          return out(r, (x) => { printQuestion(x.question); printWrite(x, '已修改') })
        }
        case 'rm': {
          confirmed('删除题目')
          return out(await ops.removeQuestion(need(a1, '题目 id')), (x) => printWrite(x, `已删除 ${x.removed.id}`))
        }
        case 'import': {
          const file = need(a1, '要导入的文件')
          const text = readFile(file).toString('utf8')
          const items = /\.csv$/i.test(file) ? parseCsv(text) : JSON.parse(text.replace(/^﻿/, ''))
          const r = await ops.importQuestions(Array.isArray(items) ? items : [items], { mode: opts.mode || 'add', dryRun })
          return out(r, (x) => {
            for (const it of x.report) console.log(`  ${it.action === 'add' ? '+ 新增' : '~ 更新'} ${it.id}（${it.where}）`)
            if (x.dryRun) for (const w of x.warnings) console.log(`  ⚠ ${w}`)
            printWrite(x, `已导入（新增 ${x.added}，更新 ${x.updated}）`)
          })
        }
        case 'export': {
          const list = await ops.listQuestions({ game: opts.game, set: opts.set, search: opts.search })
          const fmt = opts.format || (opts.out && /\.csv$/i.test(opts.out) ? 'csv' : 'json')
          const text = fmt === 'csv' ? toCsv(list) : JSON.stringify(list, null, 2) + '\n'
          if (opts.out) {
            fs.writeFileSync(path.resolve(process.cwd(), opts.out), text)
            return out({ file: opts.out, count: list.length }, (d) => console.log(`✔ 已导出 ${d.count} 道题到 ${d.file}`))
          }
          return process.stdout.write(text)
        }
      }
      break
    }

    case 'set': {
      switch (action) {
        case 'list': {
          const s = await ops.getState()
          return out(Object.entries(s.sets).map(([id, x]) => ({ id, ...x, ...s.registry.sets[id], count: s.questions.filter((q) => q.set === id).length })), (l) => {
            for (const x of l) console.log(`${x.id.padEnd(10)} ${x.name}（${x.count} 题）  ${x.desc || ''}  [作品 ${x.game}]`)
          })
        }
        case 'add': return out(await ops.addSet(need(a1, '题组 id'), { name: need(opts.name, '--name'), desc: opts.desc, game: opts.game, note: opts.note }), (x) => printWrite(x, '已新增题组'))
        case 'edit': return out(await ops.updateSet(need(a1, '题组 id'), { name: opts.name, desc: opts.desc, game: opts.game, note: opts.note }), (x) => printWrite(x, '已修改题组'))
        case 'rm': confirmed('删除题组'); return out(await ops.removeSet(need(a1, '题组 id'), { moveTo: opts['move-to'] }), (x) => printWrite(x, `已删除题组（移走 ${x.moved} 道题）`))
      }
      break
    }

    case 'cast': {
      switch (action) {
        case 'list': {
          const s = await ops.getState()
          const l = s.cast.filter((c) => !opts.game || c.game === opts.game)
          return out(l, (x) => { for (const c of x) console.log(`${c.id.padEnd(16)} ${c.game.padEnd(6)} ${c.name}${s.files.cast.includes(c.id) ? '' : '  （缺图）'}`); console.log(`共 ${x.length} 个`) })
        }
        case 'add': return out(await ops.addCast({ id: need(a1, '角色 id'), game: need(opts.game, '--game'), name: need(opts.name, '--name') }, readFile(need(opts.image, '--image')), { mode: opts.mode }), (x) => printWrite(x, `已新增作品角色（图片 ${x.image.width}×${x.image.height}，${x.image.mode}）`))
        case 'edit': return out(await ops.updateCast(need(a1, '角色 id'), { game: opts.game, name: opts.name }), (x) => printWrite(x, '已修改'))
        case 'image': return out(await ops.setCastImage(need(a1, '角色 id'), readFile(need(a2, '图片文件')), { mode: opts.mode }), (x) => printWrite(x, `已更换头像（${x.image.width}×${x.image.height}，${x.image.mode}）`))
        case 'rm': confirmed('删除作品角色'); return out(await ops.removeCast(need(a1, '角色 id')), (x) => printWrite(x, '已删除'))
      }
      break
    }

    case 'persona': {
      switch (action) {
        case 'list': {
          const s = await ops.getState()
          return out(s.personas, (p) => { for (const [id, x] of Object.entries(p)) console.log(`${id.padEnd(9)} ${x.who}「${x.title}」 ${x.glyph} ${x.color}${s.files.chars.includes(id) ? '' : '  （无形象图）'}\n          ${x.line}`) })
        }
        case 'edit': return out(await ops.updatePersona(need(a1, '角色 id'), { who: opts.who, title: opts.title, line: opts.line, glyph: opts.glyph, color: opts.color }), (x) => printWrite(x, '已修改'))
        case 'image': return out(await ops.setPersonaImage(need(a1, '角色 id'), readFile(need(a2, '图片文件')), { mode: opts.mode }), (x) => printWrite(x, `已更换形象图（${x.image.width}×${x.image.height}，${x.image.mode}）`))
        case 'rm-image': confirmed('删除形象图'); return out(await ops.removePersonaImage(need(a1, '角色 id')), (x) => printWrite(x, '已删除形象图（将显示文字徽章）'))
      }
      break
    }

    case 'icon': {
      switch (action) {
        case 'list': {
          const s = await ops.getState()
          return out(s.registry.icons, (r) => { for (const [id, x] of Object.entries(r)) console.log(`${id.padEnd(14)} ${x.game.padEnd(7)} ${x.note || ''}`) })
        }
        case 'set': return out(await ops.setIcon(need(a1, '图标名'), readFile(need(a2, 'SVG 文件')).toString('utf8'), { game: opts.game, note: opts.note }), (x) => printWrite(x, '已保存图标'))
        case 'rm': confirmed('删除图标'); return out(await ops.removeIcon(need(a1, '图标名')), (x) => printWrite(x, '已删除图标'))
      }
      break
    }

    case 'reg': {
      switch (action) {
        case 'list': {
          const s = await ops.getState()
          const kinds = a1 ? [a1] : Object.keys(REGISTRY_KINDS)
          const data = Object.fromEntries(kinds.map((k) => [k, s.registry[k]]))
          return out(data, (d) => {
            for (const [k, reg] of Object.entries(d)) {
              if (!reg) throw new AdminError(`未知类别 ${k}`)
              console.log(`# ${REGISTRY_KINDS[k].label}（${k}）`)
              for (const [id, x] of Object.entries(reg)) console.log(`  ${id.padEnd(12)} ${x.game.padEnd(7)} ${x.also ? `also ${x.also.join(',')} ` : ''}${x.note || ''}`)
            }
          })
        }
        case 'edit': return out(await ops.updateRegistry(need(a1, '类别'), need(a2, 'id'), { game: opts.game, also: opts.also, note: opts.note }), (x) => printWrite(x, '已修改登记'))
      }
      break
    }

    case 'backup': {
      if (action === 'list') {
        return out(ops.backups(), (l) => {
          if (!l.length) return console.log('还没有备份')
          for (const b of l.slice(0, 30)) console.log(`${b.id}  ${b.label}  （${b.files.map((f) => f.file).join('、')}）`)
        })
      }
      if (action === 'restore') { confirmed('恢复备份'); return out(await ops.restore(need(a1, '备份编号')), (x) => printWrite(x, `已恢复到「${x.restored.label}」之前`)) }
      break
    }
    case 'format': return out(await ops.reformat(), (x) => printWrite(x, '已重新格式化'))
    case 'catalog': process.exitCode = await runChild(process.execPath, ['--no-warnings', 'scripts/catalog.mjs']); return
    case 'pack': process.exitCode = await runChild('npm', ['run', 'pack:minitool']); return
  }
  throw new AdminError(`未知命令：${pos.join(' ')}\n运行 npm run admin -- help 查看用法`, { code: 'bad_args' })
}

main().catch(fail)
