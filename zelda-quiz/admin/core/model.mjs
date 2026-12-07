// 数据模型：把各个源码文件里的数据读成一个对象，校验，再按固定格式写回。
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { REGIONS, ASSET_DIRS, abs, readRegion, replaceRegion, commit, AdminError } from './files.mjs'

export const QUIZ_SIZE = 10
export const VIBES = ['evil', 'silly']
export const ID_RE = /^[a-z][a-z0-9_]{0,31}$/
export const COLOR_RE = /^#[0-9a-fA-F]{6}$/

// 素材登记的四类（assets.js）
export const REGISTRY_KINDS = {
  characters: { region: 'CHARACTERS', label: '评价角色' },
  themes: { region: 'CARD_THEMES', label: '成绩单主题' },
  icons: { region: 'ICONS', label: '图标' },
  sets: { region: 'QUESTION_SETS', label: '题组' },
}

// 各类记录写回时的字段顺序（未列出的字段排在后面）
const FIELD_ORDER = {
  QUESTIONS: ['id', 'game', 'set', 'scope', 'placeholder', 'q', 'options', 'answer', 'vibe', 'explain'],
  CAST: ['id', 'game', 'name'],
  SETS: ['name', 'desc'],
  REGISTRY: ['game', 'also', 'note'],
  PERSONAS: ['who', 'title', 'line', 'glyph', 'color'],
}

// ---------- 读取 ----------
async function loadGames() {
  const url = pathToFileURL(abs('src/data/games.js')).href + `?t=${Date.now()}`
  const m = await import(url)
  return { GAMES: m.GAMES, SERIES: m.SERIES, SERIES_INFO: m.SERIES_INFO }
}

// card.js 依赖 uni 运行时、带函数，不能直接执行；只从源码里读出主题的键
function themeIdsFromSource() {
  const src = fs.readFileSync(abs('src/utils/card.js'), 'utf8')
  const start = src.indexOf('export const THEMES = {')
  const body = src.slice(start, src.indexOf('\n}', start))
  return [...body.matchAll(/^ {2}(\w+): \{\s*name:/gm)].map((m) => m[1])
}

function listFiles(dir, ext) {
  const d = abs(dir)
  return fs.existsSync(d) ? fs.readdirSync(d).filter((f) => f.endsWith(ext)).map((f) => f.slice(0, -ext.length)).sort() : []
}

export async function loadModel() {
  const { GAMES, SERIES, SERIES_INFO } = await loadGames()
  return {
    games: GAMES,
    series: SERIES,
    seriesInfo: SERIES_INFO,
    sets: readRegion('SETS'),
    questions: readRegion('QUESTIONS'),
    cast: readRegion('CAST'),
    personas: readRegion('PERSONAS'),
    registry: {
      characters: readRegion('CHARACTERS'),
      themes: readRegion('CARD_THEMES'),
      icons: readRegion('ICONS'),
      sets: readRegion('QUESTION_SETS'),
    },
    themeIds: themeIdsFromSource(),
    files: {
      chars: listFiles(ASSET_DIRS.chars, '.png'),
      cast: listFiles(ASSET_DIRS.cast, '.png'),
      icons: listFiles(ASSET_DIRS.icons, '.svg'),
    },
  }
}

// 磁盘上当前的数据（作品表沿用 m 的），用于对比“改之前”的校验结果
function diskModel(m) {
  return {
    ...m,
    sets: readRegion('SETS'),
    questions: readRegion('QUESTIONS'),
    cast: readRegion('CAST'),
    personas: readRegion('PERSONAS'),
    registry: { characters: readRegion('CHARACTERS'), themes: readRegion('CARD_THEMES'), icons: readRegion('ICONS'), sets: readRegion('QUESTION_SETS') },
    files: { chars: listFiles(ASSET_DIRS.chars, '.png'), cast: listFiles(ASSET_DIRS.cast, '.png'), icons: listFiles(ASSET_DIRS.icons, '.svg') },
  }
}

export const isGameId =(m, id) => id === m.series || m.games.some((g) => g.id === id)
export const gameName = (m, id) => (id === m.series ? '系列通用' : `《${(m.games.find((g) => g.id === id) || { zh: id }).zh}》`)

// ---------- 写回格式 ----------
const IDENT = /^[A-Za-z_$][\w$]*$/
function str(s) {
  return `'${String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, '\\n')}'`
}
function key(k) {
  return IDENT.test(k) || /^\d+$/.test(k) ? k : str(k)
}
function ordered(obj, order = []) {
  const keys = Object.keys(obj).filter((k) => obj[k] !== undefined)
  return [...order.filter((k) => keys.includes(k)), ...keys.filter((k) => !order.includes(k))]
}
export function lit(v, order) {
  if (v === null) return 'null'
  if (typeof v === 'string') return str(v)
  if (typeof v === 'number' || typeof v === 'boolean') return String(v)
  if (Array.isArray(v)) return `[${v.map((x) => lit(x)).join(', ')}]`
  const ks = ordered(v, order)
  return ks.length ? `{ ${ks.map((k) => `${key(k)}: ${lit(v[k])}`).join(', ')} }` : '{}'
}

function arrayRegion(name, items, order, groupBy) {
  const out = [`export const ${name} = [`]
  let last
  items.forEach((it, i) => {
    const g = groupBy ? groupBy(it) : null
    if (groupBy && g !== last) {
      if (i > 0) out.push('')
      out.push(`  // ---- ${g} ----`)
      last = g
    }
    out.push(`  ${lit(it, order)},`)
  })
  out.push(']')
  return out.join('\n')
}

function mapRegion(name, obj, order) {
  return [`export const ${name} = {`, ...Object.entries(obj).map(([k, v]) => `  ${key(k)}: ${lit(v, order)},`), '}'].join('\n')
}

function regionCode(m, name) {
  const byGame = (x) => (x.game === m.series ? '系列常识' : gameName(m, x.game).replace(/[《》]/g, ''))
  switch (name) {
    case 'QUESTIONS': return arrayRegion(name, m.questions, FIELD_ORDER.QUESTIONS, byGame)
    case 'CAST': return arrayRegion(name, m.cast, FIELD_ORDER.CAST, byGame)
    case 'SETS': return mapRegion(name, m.sets, FIELD_ORDER.SETS)
    case 'PERSONAS': return mapRegion(name, m.personas, FIELD_ORDER.PERSONAS)
    case 'CHARACTERS': return mapRegion(name, m.registry.characters, FIELD_ORDER.REGISTRY)
    case 'CARD_THEMES': return mapRegion(name, m.registry.themes, FIELD_ORDER.REGISTRY)
    case 'ICONS': return mapRegion(name, m.registry.icons, FIELD_ORDER.REGISTRY)
    case 'QUESTION_SETS': return mapRegion(name, m.registry.sets, FIELD_ORDER.REGISTRY)
    default: throw new Error(`unknown region ${name}`)
  }
}

// ---------- 校验 ----------
// 与 scripts/catalog.mjs --check 的检查一致，并多做字段级检查。
// pending.files 用来表示“这次提交会新增 / 删除的素材文件”，以便在落盘前就能校验。
export function validate(m, pending = {}) {
  const errors = []
  const warnings = []
  const files = {
    chars: applyPending(m.files.chars, pending.chars),
    cast: applyPending(m.files.cast, pending.cast),
    icons: applyPending(m.files.icons, pending.icons),
  }
  const game = (id) => isGameId(m, id)

  // 题组
  for (const [id, s] of Object.entries(m.sets)) {
    if (!ID_RE.test(id)) errors.push(`题组 ${id}：编号只能用小写字母开头的小写字母、数字、下划线（最长 32 位）`)
    if (!s.name || !String(s.name).trim()) errors.push(`题组 ${id}：缺少名称 name`)
    if (!s.desc || !String(s.desc).trim()) warnings.push(`题组 ${id}：没有简介 desc，首页会显示空白`)
    const n = m.questions.filter((q) => q.set === id && q.scope !== 'out').length
    if (n < QUIZ_SIZE) warnings.push(`题组 ${id}「${s.name}」只有 ${n} 道题，不足 ${QUIZ_SIZE} 道时这一模式每天抽不满 ${QUIZ_SIZE} 题`)
  }

  // 题目
  const seen = new Set()
  for (const q of m.questions) {
    const p = `题目 ${q.id || '(没有 id)'}`
    if (!q.id || !ID_RE.test(q.id)) errors.push(`${p}：id 只能用小写字母开头的小写字母、数字、下划线（最长 32 位）`)
    if (seen.has(q.id)) errors.push(`${p}：id 重复`)
    seen.add(q.id)
    if (!q.game) errors.push(`${p}：缺少 game（出自哪部作品）`)
    if (q.scope !== undefined && q.scope !== 'out') errors.push(`${p}：scope 只能是 'out'（游戏外，不出题）或不写`)
    else if (!game(q.game)) errors.push(`${p}：game '${q.game}' 不是已知作品编号`)
    if (!m.sets[q.set]) errors.push(`${p}：set '${q.set}' 不在题组列表里`)
    if (typeof q.q !== 'string' || !q.q.trim()) errors.push(`${p}：题干 q 不能为空`)
    else if (q.q.length > 60) warnings.push(`${p}：题干有 ${q.q.length} 个字，手机上会折成好几行`)
    if (!Array.isArray(q.options) || q.options.length < 2 || q.options.length > 4) {
      errors.push(`${p}：options 需要 2~4 个选项`)
    } else {
      q.options.forEach((o, i) => {
        if (typeof o !== 'string' || !o.trim()) errors.push(`${p}：第 ${i + 1} 个选项为空`)
        else if (o.length > 24) warnings.push(`${p}：第 ${i + 1} 个选项有 ${o.length} 个字，偏长`)
      })
      if (new Set(q.options.map((o) => String(o).trim())).size !== q.options.length) errors.push(`${p}：有重复的选项`)
      if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.options.length) errors.push(`${p}：answer 必须是 0~${q.options.length - 1} 之间的整数（正确选项的下标）`)
    }
    if (q.vibe !== undefined) {
      if (typeof q.vibe !== 'object' || Array.isArray(q.vibe) || q.vibe === null) errors.push(`${p}：vibe 必须是 { 下标: 'evil' | 'silly' } 这样的对象`)
      else {
        for (const [k, v] of Object.entries(q.vibe)) {
          const i = Number(k)
          if (!Number.isInteger(i) || !q.options || i < 0 || i >= q.options.length) errors.push(`${p}：vibe 的下标 ${k} 超出选项范围`)
          else if (i === q.answer) errors.push(`${p}：正确答案不能标成 ${v}（vibe 只给干扰项用）`)
          if (!VIBES.includes(v)) errors.push(`${p}：vibe 的值只能是 evil 或 silly，不是 '${v}'`)
        }
      }
    }
    if (!q.vibe || !Object.keys(q.vibe).length) warnings.push(`${p}：没有 evil / silly 干扰项，「加农本农」评价在这题上没有机会出现`)
    if (q.explain !== undefined && typeof q.explain !== 'string') errors.push(`${p}：explain 必须是文字`)
  }
  const ph = m.questions.filter((q) => q.placeholder).length
  if (ph) warnings.push(`还有 ${ph} 道占位题（placeholder: true）`)

  // 作品角色头像
  const castIds = new Set()
  for (const c of m.cast) {
    const p = `作品角色 ${c.id}`
    if (!ID_RE.test(c.id || '')) errors.push(`${p}：id 只能用小写字母开头的小写字母、数字、下划线`)
    if (castIds.has(c.id)) errors.push(`${p}：id 重复`)
    castIds.add(c.id)
    if (!game(c.game) || c.game === m.series) errors.push(`${p}：game '${c.game}' 不是具体作品的编号（作品角色不能用 series）`)
    if (!c.name || !String(c.name).trim()) errors.push(`${p}：缺少中文名 name`)
    if (!files.cast.includes(c.id)) errors.push(`${p}：还没有图片 src/static/chars/cast/${c.id}.png`)
  }
  for (const id of files.cast) if (!castIds.has(id)) errors.push(`作品角色图 cast/${id}.png：没有登记（请在“作品角色”里添加，或删除这张图）`)
  for (const g of m.games) if (!m.cast.some((c) => c.game === g.id)) warnings.push(`${gameName(m, g.id)}还没有作品角色头像`)

  // 评价角色文字
  for (const [id, p] of Object.entries(m.personas)) {
    const pre = `评价角色 ${id}`
    for (const f of ['who', 'title', 'line']) if (!p[f] || !String(p[f]).trim()) errors.push(`${pre}：${f} 不能为空`)
    if (!p.glyph || [...String(p.glyph)].length !== 1) errors.push(`${pre}：glyph 必须是 1 个字`)
    if (!COLOR_RE.test(p.color || '')) errors.push(`${pre}：color 必须是 #RRGGBB 形式的颜色`)
  }

  // 素材登记（assets.js）
  const personaIds = Object.keys(m.personas)
  const check = (label, reg, actual, where) => {
    for (const [id, a] of Object.entries(reg)) {
      if (!game(a.game)) errors.push(`${label} ${id}：game '${a.game}' 不是已知作品编号`)
      if (a.also !== undefined && !Array.isArray(a.also)) errors.push(`${label} ${id}：also 必须是作品编号数组`)
      for (const g of a.also || []) if (!game(g)) errors.push(`${label} ${id}：also 里的 '${g}' 不是已知作品编号`)
      if (!actual.includes(id)) errors.push(`${label} ${id}：已登记，但${where}里没有`)
    }
    for (const id of actual) if (!reg[id]) errors.push(`${label} ${id}：${where}里有，但没有登记作品`)
  }
  check('评价角色', m.registry.characters, personaIds, ' persona.js ')
  check('主题', m.registry.themes, m.themeIds, ' card.js ')
  check('图标', m.registry.icons, files.icons, ' static/icons ')
  check('题组', m.registry.sets, Object.keys(m.sets), '题组列表')
  for (const id of files.chars) if (!m.registry.characters[id]) errors.push(`角色图 ${id}.png：没有登记（文件名要和评价角色 id 一致）`)
  for (const id of personaIds) if (!files.chars.includes(id)) warnings.push(`评价角色 ${id}：还没有 Q 版形象图，会显示文字徽章`)

  return { errors, warnings }
}

function applyPending(list, p) {
  if (!p) return list
  const s = new Set(list)
  for (const a of p.add || []) s.add(a)
  for (const r of p.remove || []) s.delete(r)
  return [...s].sort()
}

// 校验一次修改：错误全部报告；提示只报告这次新产生的
export function checkChange(m, pending) {
  const { errors, warnings } = validate(m, pending)
  const before = new Set(validate(diskModel(m)).warnings)
  return { errors, warnings: warnings.filter((w) => !before.has(w)) }
}

// ---------- 保存 ----------
// regions：本次改动的数据区块名；extra：额外的文件改动（图片等）；pending：给校验用的素材增删
// 校验有错误就整体拒绝，什么都不写。
export function save(m, { regions = [], extra = [], pending = {}, label = '修改数据', force = false } = {}) {
  // 只报告这次修改新产生的提示；原本就有的提示不重复打扰（完整列表看 check / 概览）
  const { errors, warnings } = checkChange(m, pending)
  if (errors.length && !force) {
    throw new AdminError(`校验未通过，没有写入任何文件（${errors.length} 个错误）`, { code: 'validation_failed', errors, warnings, status: 422 })
  }
  const byFile = {}
  for (const name of regions) {
    const file = REGIONS[name]
    if (!byFile[file]) byFile[file] = fs.readFileSync(abs(file), 'utf8')
    byFile[file] = replaceRegion(byFile[file], name, regionCode(m, name), file)
  }
  const changes = [...Object.entries(byFile).map(([file, data]) => ({ file, data })), ...extra]
  const backup = commit(changes, label)
  return { backup, warnings, files: changes.map((c) => c.file) }
}

// 只重新格式化，不改内容（升级、手改后整理用）
export function formatAll(m) {
  return save(m, { regions: Object.keys(REGIONS), label: '整理数据格式' })
}

export function relPathOf(kind, id) {
  if (kind === 'cast') return `${ASSET_DIRS.cast}/${id}.png`
  if (kind === 'chars') return `${ASSET_DIRS.chars}/${id}.png`
  if (kind === 'icons') return `${ASSET_DIRS.icons}/${id}.svg`
  throw new Error(kind)
}
