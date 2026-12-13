// 校验日文 / 英文题库（src/data/questions.i18n.js）和中文题库是否对得上：
// 每道题都有 ja、en；选项数和中文版一致；没有重复选项、空文本。
// 用法：node --no-warnings scripts/check-i18n.mjs      （pack:minitool 会自动跑）
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const load = (f) => import(pathToFileURL(path.join(ROOT, 'src/data', f)).href)
const { QUESTIONS } = await load('questions.js')
const { I18N } = await load('questions.i18n.js')

const errors = []
const ids = new Set(QUESTIONS.map((q) => q.id))
for (const q of QUESTIONS) {
  for (const l of ['ja', 'en']) {
    const t = I18N[q.id] && I18N[q.id][l]
    const p = `${q.id}.${l}`
    if (!t) { errors.push(`${p}：缺少译文`); continue }
    const [text, options, explain] = t
    if (typeof text !== 'string' || !text.trim()) errors.push(`${p}：题干为空`)
    if (!Array.isArray(options) || options.length !== q.options.length) {
      errors.push(`${p}：选项数 ${options && options.length}，中文版是 ${q.options.length}`)
    } else {
      if (options.some((o) => typeof o !== 'string' || !o.trim())) errors.push(`${p}：有空选项`)
      if (new Set(options.map((o) => o.trim())).size !== options.length) errors.push(`${p}：有重复的选项`)
    }
    if (explain !== undefined && (typeof explain !== 'string' || !explain.trim())) errors.push(`${p}：解析为空`)
    if (/[一-鿿]/.test(l === 'en' ? JSON.stringify(t) : '')) errors.push(`${p}：英文里混有汉字`)
  }
}
for (const id of Object.keys(I18N)) if (!ids.has(id)) errors.push(`${id}：题库里已经没有这道题，译文可以删掉`)

if (errors.length) {
  console.error(`✘ 日英题库有 ${errors.length} 处问题：\n` + errors.map((e) => '  ' + e).join('\n'))
  process.exit(1)
}
console.log(`✔ 日英题库和中文题库一致：${QUESTIONS.length} 道 × 2 种语言`)
