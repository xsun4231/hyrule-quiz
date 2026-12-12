// 角色评价：根据答题的正确数、速度、选项风味和前后半场表现，给出一个塞尔达角色身份。
// 规则按顺序匹配，命中第一个即返回；越特殊的放越前面。
//
// 每个角色：
//   id     与 Q 版形象文件名对应：src/static/chars/<id>.png（见 prompts/chibi-characters.md）
//   who    角色名（显示在头像下）
//   title  评价称号（卡片上最大的字）
//   line   一句俏皮评语
//   glyph  没有形象图时，徽章里显示的一个字
//   color  徽章底色
// #ifndef H5-DOUYIN
import charImages from 'virtual:char-images'
import { ROSTER } from '../data/roster.js'
import { CHARACTERS } from '../data/assets.js'
// #endif
// #ifdef H5-DOUYIN
import { PERSONAS, personaImage } from '../brand/douyin.js'
// #endif

// #ifdef H5-DOUYIN
export { PERSONAS, personaImage }
// #endif
// #ifndef H5-DOUYIN
// @admin-data PERSONAS —— 由数据管理子系统（npm run admin）读写，手改请保持一项一行
export const PERSONAS = {
  hero: { who: '林克', title: '时之勇者', line: '又快又准，大师之剑为你而鸣！', glyph: '勇', color: '#3f8f4f' },
  zelda: { who: '塞尔达公主', title: '智慧的公主', line: '每一题都深思熟虑，智慧之力在你手中。', glyph: '智', color: '#4f74c8' },
  ganon: { who: '加农多夫', title: '加农本农', line: '离谱又邪恶的选项全被你选中，海拉鲁又要遭殃了。', glyph: '魔', color: '#7a2f3f' },
  korok: { who: '克洛格', title: '呀哈哈', line: '一题都没答对……送你一颗克洛格的种子吧！', glyph: '呀', color: '#c9a227' },
  revali: { who: '力巴尔', title: '风之英杰', line: '快得像一阵风，就差那么一点点完美。', glyph: '风', color: '#4aa3b5' },
  purah: { who: '普尔亚', title: '希卡博士', line: '严谨推理，研究所的数据都被你答完了。', glyph: '博', color: '#d0628c' },
  awake: { who: '复苏的林克', title: '记忆复苏中', line: '开局迷糊，越答越清醒，力量正在回来！', glyph: '醒', color: '#5a9a7a' },
  daruk: { who: '达尔克尔', title: '鼓隆冲撞', line: '想都不想直接冲，居然大多都撞对了！', glyph: '撞', color: '#b0623a' },
  mipha: { who: '米法', title: '温柔的英杰', line: '稳稳当当，是让人安心的冒险伙伴。', glyph: '温', color: '#c84b4b' },
  bokoblin: { who: '波克布林', title: '冲就完事了', line: '选项还没看完手就点下去了，嘿呀！', glyph: '嘿', color: '#c0573a' },
  paya: { who: '帕雅', title: '害羞的思考者', line: '想了好久好久……下次一定能答对的！', glyph: '羞', color: '#8a6fb8' },
  beedle: { who: '贝德勒', title: '旅行商人', line: '知识暂时缺货，欢迎下次光临～', glyph: '商', color: '#d08a2e' },
}
// @admin-data-end PERSONAS
// #endif

const FAST_MS = 6000 // 平均每题 ≤ 6 秒算“快”
const RUSH_MS = 3500 // 平均每题 ≤ 3.5 秒算“莽”
const SLOW_MS = 15000 // 平均每题 ≥ 15 秒算“慢”

// 兼容旧成绩：没有逐题记录时用 marks + 总用时估算
function answersOf(r) {
  if (r.answers && r.answers.length) return r.answers
  const n = r.marks ? r.marks.length : 0
  const per = n ? r.ms / n : 0
  return (r.marks || []).map((ok) => ({ ok, ms: per, vibe: '' }))
}

export function statsOf(result) {
  const a = answersOf(result)
  const n = a.length
  const correct = a.filter((x) => x.ok).length
  const half = Math.floor(n / 2)
  const firstOk = a.slice(0, half).filter((x) => x.ok).length
  const secondOk = a.slice(n - half).filter((x) => x.ok).length
  return {
    n,
    correct,
    rate: n ? correct / n : 0,
    avgMs: n ? a.reduce((s, x) => s + (x.ms || 0), 0) / n : 0,
    evil: a.filter((x) => x.vibe === 'evil').length,
    silly: a.filter((x) => x.vibe === 'silly').length,
    comeback: secondOk - firstOk,
  }
}

export function personaIdOf(result) {
  const s = statsOf(result)
  if (!s.n) return 'beedle'
  const weird = s.evil + s.silly
  if (s.correct === s.n) return s.avgMs <= FAST_MS ? 'hero' : 'zelda'
  if (weird >= Math.ceil(s.n / 2)) return 'ganon'
  if (s.correct === 0) return 'korok'
  if (s.rate >= 0.8) return s.avgMs <= FAST_MS ? 'revali' : 'purah'
  if (s.rate >= 0.4 && s.comeback >= 3) return 'awake'
  if (s.rate >= 0.5) return s.avgMs <= RUSH_MS + 1500 ? 'daruk' : 'mipha'
  if (s.avgMs <= RUSH_MS) return 'bokoblin'
  if (s.avgMs >= SLOW_MS) return 'paya'
  return 'beedle'
}

// #ifndef H5-DOUYIN
// 有 Q 版形象图时返回相对路径，否则返回空串（界面和卡片会画文字徽章）
export function personaImage(id) {
  if (charImages.indexOf(id) < 0) return ''
  // #ifdef H5
  return `./static/chars/${id}.png`
  // #endif
  // #ifndef H5
  return `/static/chars/${id}.png`
  // #endif
}
// #endif

// 本轮答过的作品（旧成绩没有逐题作品记录时为空）
function gamesOf(result) {
  const set = {}
  ;(result.answers || []).forEach((a) => { if (a && a.game) set[a.game] = true })
  return set
}

function hashOf(str) {
  let h = 0
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0
  return h
}

// 同一份成绩每次挑出同一位角色（结果页、成绩单、答题记录一致）
function seedOf(result) {
  return `${result.date || ''}|${result.ms || 0}|${(result.marks || []).map((ok) => (ok ? 1 : 0)).join('')}`
}

// #ifndef H5-DOUYIN
function rosterEntry(r) {
  // #ifdef H5
  const image = `./static/chars/cast/${r.id}.png`
  // #endif
  // #ifndef H5
  const image = `/static/chars/cast/${r.id}.png`
  // #endif
  return Object.assign({}, r, { image })
}
// #endif

// 先按规则定档位，再从这个档位的角色池里挑一位（见 src/data/roster.js）
export function personaOf(result) {
  const tier = personaIdOf(result)
  const base = Object.assign({ id: tier, tier, image: personaImage(tier) }, PERSONAS[tier])
  // #ifdef H5-DOUYIN
  return base
  // #endif
  // #ifndef H5-DOUYIN
  const pool = [Object.assign({ game: (CHARACTERS[tier] || {}).game || '' }, base)]
    .concat(ROSTER.filter((r) => r.tier === tier).map(rosterEntry))
  const played = gamesOf(result)
  const hit = pool.filter((p) => played[p.game])
  const list = hit.length ? hit : pool
  return list[hashOf(seedOf(result)) % list.length]
  // #endif
}

// 答题记录里存的是角色 id：基础档位 id 或角色池 id
export function personaById(id) {
  if (!id) return null
  if (PERSONAS[id]) return Object.assign({ id, tier: id }, PERSONAS[id])
  // #ifndef H5-DOUYIN
  const r = ROSTER.find((x) => x.id === id)
  if (r) return rosterEntry(r)
  // #endif
  return null
}
