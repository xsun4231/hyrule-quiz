// 业务操作：CLI 和网页版都只调用这里的函数，规则只写一份。
//
// 每个写操作的流程都一样：
//   1. （网页版）比对 rev，数据在别处被改过就拒绝，避免覆盖
//   2. 读取最新数据 → 修改内存里的副本
//   3. 整体校验，有错误就整个操作作废，什么都不写
//   4. 备份将被改动的文件 → 原子写入
//   5. 重新生成 docs/素材归类.md
// 返回 { backup, warnings, files, rev, ... }
import fs from 'node:fs'
import { spawnSync } from 'node:child_process'
import { AdminError, computeRev, listBackups, restoreBackup, abs, ROOT } from './files.mjs'
import { loadModel, save, validate, checkChange, isGameId, gameName, ID_RE, VIBES, REGISTRY_KINDS, relPathOf, formatAll } from './model.mjs'
import { prepareImage, checkSvg, findPython, IMAGE_SPECS, MODES } from './images.mjs'

function guardRev(rev) {
  if (rev && rev !== computeRev()) {
    throw new AdminError('数据已经在别处被修改过（另一个标签页、命令行或手改源码）。请刷新后再提交，你的改动还在表单里。', { code: 'conflict', status: 409 })
  }
}

function regenCatalog() {
  const r = spawnSync(process.execPath, ['--no-warnings', 'scripts/catalog.mjs'], { cwd: ROOT, encoding: 'utf8', windowsHide: true })
  return r.status === 0 ? null : `docs/素材归类.md 没能重新生成：${(r.stdout + r.stderr).trim().split('\n').slice(-3).join(' ')}`
}

function finish(result) {
  const w = regenCatalog()
  return { ...result, warnings: [...(result.warnings || []), ...(w ? [w] : [])], rev: computeRev() }
}

const notFound = (what) => new AdminError(`找不到${what}`, { code: 'not_found', status: 404 })

// ---------- 读 ----------
export async function getState() {
  const m = await loadModel()
  const { errors, warnings } = validate(m)
  const py = findPython()
  return {
    rev: computeRev(),
    games: m.games,
    series: m.series,
    seriesInfo: m.seriesInfo,
    sets: m.sets,
    questions: m.questions,
    cast: m.cast,
    personas: m.personas,
    registry: m.registry,
    themeIds: m.themeIds,
    files: m.files,
    imageSpecs: IMAGE_SPECS,
    imageModes: MODES,
    python: { available: py.available, cutout: py.cutout, exe: py.exe },
    check: { errors, warnings },
  }
}

export async function check() {
  const m = await loadModel()
  return validate(m)
}

// ---------- 题目 ----------
const ID_PREFIX = { series: 's' }

export function suggestId(m, game) {
  const prefix = ID_PREFIX[game] || game || 'q'
  const re = new RegExp(`^${prefix}(\\d+)$`)
  let max = 0
  let width = 2
  for (const q of m.questions) {
    const mm = re.exec(q.id)
    if (mm) { max = Math.max(max, Number(mm[1])); width = Math.max(width, mm[1].length) }
  }
  return `${prefix}${String(max + 1).padStart(width, '0')}`
}

// 把各种来源（表单、JSON、CSV、命令行参数）的题目整理成统一格式
export function normalizeQuestion(input, base = {}) {
  const q = { ...base }
  for (const k of ['id', 'game', 'set', 'scope', 'q', 'explain']) {
    if (input[k] !== undefined) q[k] = typeof input[k] === 'string' ? input[k].trim() : input[k]
  }
  if (input.options !== undefined) {
    q.options = (Array.isArray(input.options) ? input.options : String(input.options).split('|')).map((o) => String(o).trim()).filter((o) => o !== '')
  }
  if (input.answer !== undefined) q.answer = typeof input.answer === 'string' && input.answer.trim() !== '' ? Number(input.answer) : input.answer
  if (input.vibe !== undefined) {
    let v = input.vibe
    if (typeof v === 'string') {
      const o = {}
      for (const part of v.split(/[;,\s]+/).filter(Boolean)) {
        const [k, val] = part.split('=')
        o[k] = val
      }
      v = o
    }
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      const o = {}
      for (const [k, val] of Object.entries(v)) if (val) o[Number(k)] = String(val).trim()
      q.vibe = o
    } else q.vibe = v
  }
  if (q.explain === '') delete q.explain
  if (q.scope === '' || q.scope === null) delete q.scope
  if (q.vibe && typeof q.vibe === 'object' && !Object.keys(q.vibe).length) delete q.vibe
  if (input.placeholder === false) delete q.placeholder
  delete q._line
  return q
}

// 新题插到同一作品最后一道题之后，保持源码里按作品分段
function insertIndex(m, game) {
  for (let i = m.questions.length - 1; i >= 0; i--) if (m.questions[i].game === game) return i + 1
  return m.questions.length
}

export async function addQuestion(input, { rev, dryRun } = {}) {
  guardRev(rev)
  const m = await loadModel()
  const q = normalizeQuestion(input)
  if (!q.id) q.id = suggestId(m, q.game)
  if (m.questions.some((x) => x.id === q.id)) throw new AdminError(`题目 id ${q.id} 已存在`, { code: 'exists', status: 409 })
  m.questions.splice(insertIndex(m, q.game), 0, q)
  if (dryRun) return { dryRun: true, question: q, ...checkChange(m) }
  return finish({ question: q, ...save(m, { regions: ['QUESTIONS'], label: `新增题目 ${q.id}` }) })
}

export async function updateQuestion(id, patch, { rev, dryRun } = {}) {
  guardRev(rev)
  const m = await loadModel()
  const i = m.questions.findIndex((x) => x.id === id)
  if (i < 0) throw notFound(`题目 ${id}`)
  if (patch.id !== undefined && patch.id !== id) {
    throw new AdminError('题目 id 不能修改：玩家的成绩记录靠它对应题目。需要的话请新建一道题再删除旧题。', { code: 'id_immutable' })
  }
  const q = normalizeQuestion(patch, m.questions[i])
  for (const k of ['explain', 'vibe']) if (patch[k] === null) delete q[k]
  m.questions[i] = q
  if (dryRun) return { dryRun: true, question: q, ...checkChange(m) }
  return finish({ question: q, ...save(m, { regions: ['QUESTIONS'], label: `修改题目 ${id}` }) })
}

export async function removeQuestion(id, { rev } = {}) {
  guardRev(rev)
  const m = await loadModel()
  const i = m.questions.findIndex((x) => x.id === id)
  if (i < 0) throw notFound(`题目 ${id}`)
  const [q] = m.questions.splice(i, 1)
  return finish({ removed: q, ...save(m, { regions: ['QUESTIONS'], label: `删除题目 ${id}` }) })
}

export async function getQuestion(id) {
  const m = await loadModel()
  const q = m.questions.find((x) => x.id === id)
  if (!q) throw notFound(`题目 ${id}`)
  return q
}

export async function listQuestions({ game, set, search, placeholder } = {}) {
  const m = await loadModel()
  const s = search ? search.toLowerCase() : ''
  return m.questions.filter((q) =>
    (!game || q.game === game) &&
    (!set || q.set === set) &&
    (placeholder === undefined || !!q.placeholder === placeholder) &&
    (!s || [q.id, q.q, ...(q.options || []), q.explain || ''].some((t) => String(t).toLowerCase().includes(s))))
}

// 批量导入。mode：
//   add     只新增，遇到已存在的 id 报错
//   upsert  已存在的 id 覆盖更新，没有的新增
// 整批一起校验，任何一题有错误就整批不写入（dryRun 只出报告）。
export async function importQuestions(items, { mode = 'add', dryRun = false, rev } = {}) {
  guardRev(rev)
  if (!Array.isArray(items)) throw new AdminError('导入内容必须是题目数组')
  if (!['add', 'upsert'].includes(mode)) throw new AdminError(`未知的导入模式 ${mode}（可选 add / upsert）`)
  const m = await loadModel()
  const report = []
  const seenInBatch = new Set()
  for (const raw of items) {
    const where = raw._line ? `第 ${raw._line} 行` : `第 ${report.length + 1} 项`
    const q = normalizeQuestion(raw)
    const i = q.id ? m.questions.findIndex((x) => x.id === q.id) : -1
    if (q.id && seenInBatch.has(q.id)) throw new AdminError(`${where}：id ${q.id} 在导入文件里出现了两次`)
    if (i >= 0) {
      if (mode === 'add') throw new AdminError(`${where}：题目 id ${q.id} 已存在（如需覆盖请用 upsert 模式）`, { code: 'exists', status: 409 })
      m.questions[i] = normalizeQuestion(raw, m.questions[i])
      report.push({ id: q.id, action: 'update', where })
    } else {
      if (!q.id) q.id = suggestId(m, q.game)
      m.questions.splice(insertIndex(m, q.game), 0, q)
      report.push({ id: q.id, action: 'add', where })
    }
    seenInBatch.add(q.id)
  }
  const added = report.filter((r) => r.action === 'add').length
  const updated = report.length - added
  if (dryRun) return { dryRun: true, report, added, updated, ...checkChange(m) }
  return finish({ report, added, updated, ...save(m, { regions: ['QUESTIONS'], label: `导入题目（新增 ${added}，更新 ${updated}）` }) })
}

// ---------- 题组 ----------
export async function addSet(id, { name, desc = '', game = 'series', note = '' } = {}, { rev } = {}) {
  guardRev(rev)
  const m = await loadModel()
  if (!ID_RE.test(id || '')) throw new AdminError('题组编号只能用小写字母开头的小写字母、数字、下划线')
  if (m.sets[id]) throw new AdminError(`题组 ${id} 已存在`, { code: 'exists', status: 409 })
  m.sets[id] = { name, desc }
  m.registry.sets[id] = { game, ...(note ? { note } : {}) }
  return finish({ set: m.sets[id], ...save(m, { regions: ['SETS', 'QUESTION_SETS'], label: `新增题组 ${id}` }) })
}

export async function updateSet(id, { name, desc, game, note } = {}, { rev } = {}) {
  guardRev(rev)
  const m = await loadModel()
  if (!m.sets[id]) throw notFound(`题组 ${id}`)
  if (name !== undefined) m.sets[id].name = name
  if (desc !== undefined) m.sets[id].desc = desc
  const reg = m.registry.sets[id] || { game: 'series' }
  if (game !== undefined) reg.game = game
  if (note !== undefined) { if (note) reg.note = note; else delete reg.note }
  m.registry.sets[id] = reg
  return finish({ set: m.sets[id], ...save(m, { regions: ['SETS', 'QUESTION_SETS'], label: `修改题组 ${id}` }) })
}

// 删除题组：里面还有题时必须指定 moveTo（把题挪到另一个题组）
export async function removeSet(id, { moveTo, rev } = {}) {
  guardRev(rev)
  const m = await loadModel()
  if (!m.sets[id]) throw notFound(`题组 ${id}`)
  const qs = m.questions.filter((q) => q.set === id)
  if (qs.length) {
    if (!moveTo) throw new AdminError(`题组 ${id} 里还有 ${qs.length} 道题，请指定要把它们移到哪个题组（moveTo）`, { code: 'not_empty', status: 409 })
    if (!m.sets[moveTo] || moveTo === id) throw new AdminError(`目标题组 ${moveTo} 不存在`)
    qs.forEach((q) => { q.set = moveTo })
  }
  delete m.sets[id]
  delete m.registry.sets[id]
  return finish({ moved: qs.length, ...save(m, { regions: ['SETS', 'QUESTION_SETS', 'QUESTIONS'], label: `删除题组 ${id}` }) })
}

// ---------- 作品角色头像 ----------
export async function addCast({ id, game, name }, image, { mode = 'auto', rev } = {}) {
  guardRev(rev)
  const m = await loadModel()
  if (m.cast.some((c) => c.id === id)) throw new AdminError(`作品角色 ${id} 已存在`, { code: 'exists', status: 409 })
  if (!image) throw new AdminError('新增作品角色需要同时上传头像图片')
  const img = prepareImage(image, 'cast', mode)
  const c = { id, game, name }
  const at = (() => { for (let i = m.cast.length - 1; i >= 0; i--) if (m.cast[i].game === game) return i + 1; return gameOrderIndex(m, game) })()
  m.cast.splice(at, 0, c)
  const res = save(m, {
    regions: ['CAST'],
    extra: [{ file: relPathOf('cast', id), data: img.data }],
    pending: { cast: { add: [id] } },
    label: `新增作品角色 ${id}`,
  })
  return finish({ cast: c, image: { mode: img.mode, ...img.info }, ...res, warnings: [...img.warnings, ...res.warnings] })
}

// 没有同作品角色时，按 games.js 的作品顺序找插入位置
function gameOrderIndex(m, game) {
  const order = m.games.map((g) => g.id)
  const gi = order.indexOf(game)
  const i = m.cast.findIndex((c) => order.indexOf(c.game) > gi)
  return i < 0 ? m.cast.length : i
}

export async function updateCast(id, { game, name } = {}, { rev } = {}) {
  guardRev(rev)
  const m = await loadModel()
  const c = m.cast.find((x) => x.id === id)
  if (!c) throw notFound(`作品角色 ${id}`)
  if (game !== undefined) c.game = game
  if (name !== undefined) c.name = name
  return finish({ cast: c, ...save(m, { regions: ['CAST'], label: `修改作品角色 ${id}` }) })
}

export async function setCastImage(id, image, { mode = 'auto', rev } = {}) {
  guardRev(rev)
  const m = await loadModel()
  if (!m.cast.some((x) => x.id === id)) throw notFound(`作品角色 ${id}`)
  const img = prepareImage(image, 'cast', mode)
  const res = save(m, { extra: [{ file: relPathOf('cast', id), data: img.data }], label: `更换作品角色 ${id} 的头像` })
  return finish({ image: { mode: img.mode, ...img.info }, ...res, warnings: [...img.warnings, ...res.warnings] })
}

export async function removeCast(id, { rev } = {}) {
  guardRev(rev)
  const m = await loadModel()
  const i = m.cast.findIndex((x) => x.id === id)
  if (i < 0) throw notFound(`作品角色 ${id}`)
  m.cast.splice(i, 1)
  const extra = fs.existsSync(abs(relPathOf('cast', id))) ? [{ file: relPathOf('cast', id), data: null }] : []
  return finish(save(m, { regions: ['CAST'], extra, pending: { cast: { remove: [id] } }, label: `删除作品角色 ${id}` }))
}

// ---------- 评价角色（12 个结果角色：只改文案和形象图，不能增删，规则写在 persona.js 代码里） ----------
export async function updatePersona(id, patch, { rev } = {}) {
  guardRev(rev)
  const m = await loadModel()
  const p = m.personas[id]
  if (!p) throw notFound(`评价角色 ${id}（评价角色不能新增，判定规则在 src/utils/persona.js 代码里）`)
  for (const k of ['who', 'title', 'line', 'glyph', 'color']) if (patch[k] !== undefined) p[k] = String(patch[k]).trim()
  return finish({ persona: p, ...save(m, { regions: ['PERSONAS'], label: `修改评价角色 ${id}` }) })
}

export async function setPersonaImage(id, image, { mode = 'auto', rev } = {}) {
  guardRev(rev)
  const m = await loadModel()
  if (!m.personas[id]) throw notFound(`评价角色 ${id}`)
  const img = prepareImage(image, 'chars', mode)
  const res = save(m, { extra: [{ file: relPathOf('chars', id), data: img.data }], pending: { chars: { add: [id] } }, label: `更换评价角色 ${id} 的形象图` })
  return finish({ image: { mode: img.mode, ...img.info }, ...res, warnings: [...img.warnings, ...res.warnings] })
}

export async function removePersonaImage(id, { rev } = {}) {
  guardRev(rev)
  const m = await loadModel()
  if (!m.files.chars.includes(id)) throw notFound(`评价角色 ${id} 的形象图`)
  return finish(save(m, { extra: [{ file: relPathOf('chars', id), data: null }], pending: { chars: { remove: [id] } }, label: `删除评价角色 ${id} 的形象图` }))
}

// ---------- 图标 ----------
function iconUsedIn(name) {
  const hits = []
  const walk = (dir) => {
    for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = `${dir}/${f.name}`
      if (f.isDirectory()) { if (f.name !== 'static') walk(p) } else if (/\.(vue|js)$/.test(f.name) && fs.readFileSync(p, 'utf8').includes(`icons/${name}.svg`)) hits.push(p.slice(ROOT.length + 1))
    }
  }
  walk(abs('src'))
  return hits
}

export async function setIcon(name, svg, { game, note, rev } = {}) {
  guardRev(rev)
  if (!ID_RE.test(name.replace(/-/g, '_'))) throw new AdminError('图标名只能用小写字母、数字、- 和 _')
  const errors = checkSvg(svg)
  if (errors.length) throw new AdminError('SVG 没有通过检查', { code: 'bad_svg', errors })
  const m = await loadModel()
  const isNew = !m.registry.icons[name]
  if (isNew) {
    if (!game) throw new AdminError('新图标需要指定所属作品 game（系列通用写 series）')
    m.registry.icons[name] = { game, ...(note ? { note } : {}) }
  } else {
    if (game) m.registry.icons[name].game = game
    if (note !== undefined) m.registry.icons[name].note = note
  }
  const res = save(m, {
    regions: ['ICONS'],
    extra: [{ file: relPathOf('icons', name), data: svg }],
    pending: { icons: { add: [name] } },
    label: `${isNew ? '新增' : '更换'}图标 ${name}`,
  })
  return finish({ ...res, warnings: [...(isNew ? ['新图标需要在页面代码里引用（/static/icons/' + name + '.svg）才会显示'] : []), ...res.warnings] })
}

export async function removeIcon(name, { rev } = {}) {
  guardRev(rev)
  const used = iconUsedIn(name)
  if (used.length) throw new AdminError(`图标 ${name} 还在被使用：${used.join('、')}。请先改代码再删除。`, { code: 'in_use', status: 409 })
  const m = await loadModel()
  if (!m.registry.icons[name]) throw notFound(`图标 ${name}`)
  delete m.registry.icons[name]
  return finish(save(m, { regions: ['ICONS'], extra: [{ file: relPathOf('icons', name), data: null }], pending: { icons: { remove: [name] } }, label: `删除图标 ${name}` }))
}

// ---------- 素材登记（作品归属 / 备注） ----------
export async function updateRegistry(kind, id, { game, also, note } = {}, { rev } = {}) {
  guardRev(rev)
  const k = REGISTRY_KINDS[kind]
  if (!k) throw new AdminError(`未知的登记类别 ${kind}，可选：${Object.keys(REGISTRY_KINDS).join(' / ')}`)
  const m = await loadModel()
  const e = m.registry[kind][id]
  if (!e) throw notFound(`${k.label} ${id} 的登记`)
  if (game !== undefined) e.game = game
  if (also !== undefined) {
    const list = Array.isArray(also) ? also : String(also).split(/[,，\s]+/).filter(Boolean)
    if (list.length) e.also = list; else delete e.also
  }
  if (note !== undefined) { if (note) e.note = note; else delete e.note }
  return finish({ entry: e, ...save(m, { regions: [k.region], label: `修改${k.label} ${id} 的登记` }) })
}

// ---------- 备份 ----------
export function backups() {
  return listBackups()
}

export async function restore(id, { rev } = {}) {
  guardRev(rev)
  const r = restoreBackup(id)
  return finish({ ...r, warnings: [] })
}

export async function reformat() {
  const m = await loadModel()
  return finish(formatAll(m))
}

export { isGameId, gameName, VIBES }
