// 素材归类检查 + 总览生成
//
//   npm run catalog            检查并生成 docs/素材归类.md
//   node scripts/catalog.mjs --check   只检查（打包前会自动跑），有错误就退出码 1
//
// 检查项：
//   - 每道题都有 game，且是 games.js 里的作品编号（或 'series'）
//   - 每道题的 set 存在于 SETS
//   - src/static/chars、src/static/icons、src/static/covers 里的每个文件都在 assets.js 登记过，登记的也都有文件
//   - 角色 id 与 persona.js 一致，成绩单主题与 card.js 一致
//   - assets.js 里所有 game / also 都是合法编号
//   - 成绩单角色池（roster.js）：档位存在、有头像、题号存在、id 不重复
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SRC = path.join(ROOT, 'src')
const load = (p) => import(pathToFileURL(path.join(SRC, p)).href)

const { GAMES, SERIES, SERIES_INFO, isGameId } = await load('data/games.js')
const { QUESTIONS, SETS } = await load('data/questions.js')
const { CHARACTERS, CARD_THEMES, ICONS, QUESTION_SETS, COVERS } = await load('data/assets.js')
const { CAST } = await load('data/cast.js')
const { ROSTER } = await load('data/roster.js')

const errors = []
const warns = []

// 从源码里读出对象的键（这两个文件依赖 uni / 虚拟模块，不能直接 import）
function keysOf(file, objName, firstField) {
  const src = fs.readFileSync(path.join(SRC, file), 'utf8')
  const start = src.indexOf(`export const ${objName} = {`)
  const body = src.slice(start, src.indexOf('\n}', start))
  const re = new RegExp(`^ {2}(\\w+): \\{\\s*${firstField}:`, 'gm')
  return [...body.matchAll(re)].map((m) => m[1])
}
const personaIds = keysOf('utils/persona.js', 'PERSONAS', 'who')
const themeIds = keysOf('utils/card.js', 'THEMES', 'name')
const files = (dir, ext) =>
  fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith(ext)).map((f) => f.slice(0, -ext.length)) : []
const charFiles = files(path.join(SRC, 'static/chars'), '.png')
const iconFiles = files(path.join(SRC, 'static/icons'), '.svg')
const castFiles = files(path.join(SRC, 'static/chars/cast'), '.png')
const coverFiles = files(path.join(SRC, 'static/covers'), '.webp')

// ---- 题目 ----
const seenIds = new Set()
for (const q of QUESTIONS) {
  if (seenIds.has(q.id)) errors.push(`题目 ${q.id}：id 重复`)
  seenIds.add(q.id)
  if (!q.game) errors.push(`题目 ${q.id}：缺少 game（出自哪部作品）`)
  else if (!isGameId(q.game)) errors.push(`题目 ${q.id}：game '${q.game}' 不是已知作品编号`)
  if (!SETS[q.set]) errors.push(`题目 ${q.id}：set '${q.set}' 不在 SETS 里`)
}

// ---- 素材登记 ----
function checkRegistry(label, reg, actual, actualLabel) {
  for (const [id, a] of Object.entries(reg)) {
    if (!isGameId(a.game)) errors.push(`${label} ${id}：game '${a.game}' 不是已知作品编号`)
    for (const g of a.also || []) if (!isGameId(g)) errors.push(`${label} ${id}：also 里的 '${g}' 不是已知作品编号`)
    if (actual && !actual.includes(id)) errors.push(`${label} ${id}：已登记，但${actualLabel}里没有`)
  }
  for (const id of actual || []) if (!reg[id]) errors.push(`${label} ${id}：${actualLabel}里有，但没有在 assets.js 登记作品`)
}
checkRegistry('角色', CHARACTERS, personaIds, ' persona.js ')
checkRegistry('主题', CARD_THEMES, themeIds, ' card.js ')
checkRegistry('图标', ICONS, iconFiles, ' static/icons ')
checkRegistry('题组', QUESTION_SETS, Object.keys(SETS), ' SETS ')
checkRegistry('封面图', COVERS || {}, coverFiles, ' static/covers ')
for (const id of charFiles) if (!CHARACTERS[id]) errors.push(`角色图 ${id}.png：没有在 assets.js 登记`)
for (const id of personaIds) if (!charFiles.includes(id)) warns.push(`角色 ${id}：还没有 Q 版形象图，会显示文字徽章`)

// ---- 各作品角色头像 ----
const castIds = new Set()
for (const c of CAST) {
  if (castIds.has(c.id)) errors.push(`作品角色 ${c.id}：id 重复`)
  castIds.add(c.id)
  if (!isGameId(c.game) || c.game === SERIES) errors.push(`作品角色 ${c.id}：game '${c.game}' 不是已知作品编号`)
  if (!castFiles.includes(c.id)) errors.push(`作品角色 ${c.id}：cast.js 登记了，但 static/chars/cast 里没有图`)
}
for (const id of castFiles) if (!castIds.has(id)) errors.push(`作品角色图 cast/${id}.png：没有在 cast.js 登记`)
for (const g of GAMES) if (!CAST.some((c) => c.game === g.id)) warns.push(`《${g.zh}》还没有角色头像`)

// ---- 成绩单角色池 ----
const rosterIds = new Set(personaIds)
for (const r of ROSTER) {
  const p = `成绩单角色 ${r.id}`
  if (rosterIds.has(r.id)) errors.push(`${p}：id 和评价角色或其他成绩单角色重复`)
  rosterIds.add(r.id)
  if (!personaIds.includes(r.tier)) errors.push(`${p}：tier '${r.tier}' 不是 persona.js 里的档位`)
  if (!isGameId(r.game) || r.game === SERIES) errors.push(`${p}：game '${r.game}' 不是具体作品编号`)
  if (!castFiles.includes(r.id)) errors.push(`${p}：static/chars/cast 里没有 ${r.id}.png`)
  for (const f of ['who', 'title', 'line']) if (!r[f]) errors.push(`${p}：${f} 不能为空`)
  if (!r.glyph || [...r.glyph].length !== 1) errors.push(`${p}：glyph 必须是 1 个字`)
  if (!/^#[0-9a-f]{6}$/i.test(r.color || '')) errors.push(`${p}：color 必须是 #RRGGBB`)
  for (const q of r.from || []) if (q !== 'wiki' && !seenIds.has(q)) errors.push(`${p}：from 里的题号 ${q} 不存在`)
}
for (const t of personaIds) if (!ROSTER.some((r) => r.tier === t)) warns.push(`档位 ${t} 只有基础角色，没有扩展角色`)

const placeholders = QUESTIONS.filter((q) => q.placeholder).length
if (placeholders) warns.push(`还有 ${placeholders} 道占位题（placeholder: true）`)

// ---- 输出 ----
for (const w of warns) console.log('  ⚠', w)
for (const e of errors) console.log('  ✘', e)
if (errors.length) {
  console.log(`\n✘ 素材归类检查失败：${errors.length} 个错误`)
  process.exit(1)
}
console.log(`✔ 素材归类检查通过：${QUESTIONS.length} 道题、${Object.keys(CHARACTERS).length} 个评价角色、${CAST.length} 个作品角色、${ROSTER.length} 个成绩单扩展角色、${Object.keys(CARD_THEMES).length} 个主题、${Object.keys(ICONS).length} 个图标`)
if (process.argv.includes('--check')) process.exit(0)

// ---- 生成 docs/素材归类.md ----
const order = [...GAMES, SERIES_INFO]
const pick = (reg, gid) => Object.entries(reg).filter(([, a]) => a.game === gid)
const alsoIn = (reg, gid) => Object.entries(reg).filter(([, a]) => (a.also || []).includes(gid))
const qOf = (gid) => QUESTIONS.filter((q) => q.game === gid && q.scope !== 'out') // 游戏外的题不出，不计入

const L = []
L.push('# 素材归类总览', '')
L.push('> 由 `npm run catalog` 根据 `src/data/games.js`、`questions.js`、`assets.js` 自动生成，不要手改。', '')
L.push('## 覆盖情况', '')
L.push('| 作品 | 年份 | 平台 | 题目 | 作品角色 | 评价角色 | 主题 | 图标 |', '|---|---|---|---|---|---|---|---|')
for (const g of order) {
  const n = (reg) => pick(reg, g.id).length || ''
  const year = g.year || ''
  L.push(`| ${g.id === SERIES ? '**系列通用**' : `《${g.zh}》${g.officialZh ? '' : '*'}`} | ${year} | ${g.platform || ''} | ${qOf(g.id).length || ''} | ${CAST.filter((c) => c.game === g.id).length || ''} | ${n(CHARACTERS)} | ${n(CARD_THEMES)} | ${n(ICONS)} |`)
}
L.push('', '带 * 的是玩家社区通用叫法，暂未确认任天堂官方中文译名。', '')

L.push('## 按作品明细', '')
for (const g of order) {
  const qs = qOf(g.id)
  const cs = pick(CHARACTERS, g.id)
  const ts = pick(CARD_THEMES, g.id)
  const is = pick(ICONS, g.id)
  const sets = pick(QUESTION_SETS, g.id)
  const cAlso = alsoIn(CHARACTERS, g.id)
  const cast = CAST.filter((c) => c.game === g.id)
  if (!qs.length && !cast.length && !cs.length && !ts.length && !is.length && !sets.length && !cAlso.length) continue
  L.push(`### ${g.id === SERIES ? '系列通用' : `《${g.zh}》 ${g.en} · ${g.year}`}`, '')
  if (g.remakes && g.remakes.length) L.push(`重制 / 高清：${g.remakes.map((r) => `${r.name}（${r.year}）`).join('、')}`, '')
  if (sets.length) L.push(`- **题组**：${sets.map(([id, a]) => `\`${id}\` ${SETS[id].name}`).join('、')}`)
  if (qs.length) {
    L.push(`- **题目**（${qs.length}）：`)
    for (const q of qs) L.push(`  - \`${q.id}\`${q.placeholder ? '（占位）' : ''} ${q.q}`)
  }
  if (cast.length) L.push(`- **作品角色头像**：${cast.map((c) => `\`${c.id}\` ${c.name}`).join('、')}`)
  if (cs.length) L.push(`- **评价角色形象**：${cs.map(([id, a]) => `\`${id}\`${charFiles.includes(id) ? '' : '（缺图）'}`).join('、')}`)
  if (cAlso.length) L.push(`- **也登场的角色**：${cAlso.map(([id]) => `\`${id}\``).join('、')}`)
  if (ts.length) L.push(`- **成绩单主题**：${ts.map(([id, a]) => `\`${id}\` ${a.note}`).join('；')}`)
  if (is.length) L.push(`- **图标**：${is.map(([id]) => `\`${id}\``).join('、')}`)
  L.push('')
}

const empty = GAMES.filter((g) => !qOf(g.id).length)
L.push('## 还没有题目的作品', '')
L.push(empty.length ? empty.map((g) => `《${g.zh}》`).join('、') : '无', '')

const out = path.join(ROOT, 'docs', '素材归类.md')
fs.mkdirSync(path.dirname(out), { recursive: true })
fs.writeFileSync(out, L.join('\n'), 'utf8')
console.log('✔ 已生成', path.relative(ROOT, out))
