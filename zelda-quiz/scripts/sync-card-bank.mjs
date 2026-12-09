// 把题库同步到抖音兴趣卡「海拉鲁每日三问」的服务端题库：
//   ../hyrule-card/server/src/quiz/questions.data.ts
// 规则和抖音互动空间版一致（scripts/douyin-questions.mjs）：
// 去掉 scope: 'out' 的游戏外题和 DROP 表里的题，套用 REWRITE 表的改写，作品名换成中文。
// 用法：node --no-warnings scripts/sync-card-bank.mjs [--check]
//   --check  只比对，不写文件；题库没同步时退出码 1
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { applyDouyinQuestions } from './douyin-questions.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SRC = path.join(ROOT, 'src/data/questions.js')
const OUT = path.resolve(ROOT, '../hyrule-card/server/src/quiz/questions.data.ts')

const tmp = path.join(os.tmpdir(), `zq-card-bank-${process.pid}.mjs`)
fs.writeFileSync(tmp, applyDouyinQuestions(fs.readFileSync(SRC, 'utf8')))
const { QUESTIONS } = await import(pathToFileURL(tmp).href)
fs.unlinkSync(tmp)
const { gameOf } = await import(pathToFileURL(path.join(ROOT, 'src/data/games.js')).href)

const bank = QUESTIONS.map((q) => ({
  id: q.id,
  game: gameOf(q.game).zh,
  q: q.q,
  options: q.options,
  answer: q.answer,
  explain: q.explain || '',
}))
const text = `import type { BankQuestion } from './quiz.types';\n\nexport const BANK: BankQuestion[] = ${JSON.stringify(bank, null, 1)};\n`

const current = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : ''
if (process.argv.includes('--check')) {
  if (current !== text) {
    console.error(`✘ 兴趣卡题库没同步（题库 ${bank.length} 道），运行 npm run sync:card`)
    process.exit(1)
  }
  console.log(`✔ 兴趣卡题库已同步：${bank.length} 道`)
} else {
  fs.writeFileSync(OUT, text)
  console.log(`已写入 ${path.relative(ROOT, OUT)}：${bank.length} 道`)
}
