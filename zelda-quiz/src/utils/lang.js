// 答题页的语言切换：中 / 日 / EN。
//
// 题库只有一份（src/data/questions.js，中文）。日文、英文的题干、选项和解析放在
// src/data/questions.i18n.js，按题号对应，选项顺序和中文版一致（所以正确答案下标不变）。
// 日英文本用的是日版 / 美版游戏里的官方名称，不是从中文直译；个别只在某一种语言里成立的题
// （比如考英文版台词的）在另外两种语言里会写明“英文版里”。
//
// 抖音互动空间版（H5-DOUYIN）的题目是另外改写过的，不提供语言切换。
import { ref } from 'vue'
import { getItem, setItem } from './store.js'
import { gameOf, SERIES } from '../data/games.js'
// #ifndef H5-DOUYIN
import { I18N } from '../data/questions.i18n.js'
// #endif

const KEY = 'zq_lang'
export const LANGS = [
  { id: 'zh', label: '中', name: '中文' },
  { id: 'ja', label: '日', name: '日本語' },
  { id: 'en', label: 'EN', name: 'English' },
]
const IDS = LANGS.map((l) => l.id)

export const lang = ref('zh')

// 存档读完后调用，取回上次选的语言
export function loadLang() {
  const v = getItem(KEY)
  if (IDS.indexOf(v) >= 0) lang.value = v
}

export function setLang(id) {
  if (IDS.indexOf(id) < 0 || id === lang.value) return
  lang.value = id
  setItem(KEY, id)
}

// 按 中 → 日 → EN → 中 的顺序换到下一种
export function nextLang() {
  setLang(IDS[(IDS.indexOf(lang.value) + 1) % IDS.length])
}

// 把 buildDailyQuiz 给出的一道题换成当前语言。item.order 是打乱后每个位置对应的原选项下标。
// 找不到译文（或选项数对不上）就退回中文，保证题目永远能答。
export function localize(item, l = lang.value) {
  if (!item || l === 'zh') return item
  let t = null
  // #ifndef H5-DOUYIN
  t = I18N[item.id] && I18N[item.id][l]
  // #endif
  if (!t || !item.order || !t[1] || t[1].length !== item.order.length) return item
  return Object.assign({}, item, { q: t[0], options: item.order.map((i) => t[1][i]), explain: t[2] || '' })
}

// 题目上方的作品名
export function gameName(id, l = lang.value) {
  const g = gameOf(id)
  if (!g) return ''
  if (g.id === SERIES) return { zh: '系列常识', ja: 'シリーズ共通', en: 'Series Trivia' }[l]
  if (l === 'ja') return `『${g.ja}』`
  if (l === 'en') return g.en
  return `《${g.zh}》`
}

// 答题页界面文字。{coin} 换成平台的代币名（卢比 / 星币）。
const UI = {
  zh: {
    count: (n, total) => `第 ${n} / ${total} 题`,
    practice: ' · 练习（今日{coin}已领）',
    seconds: (t) => `${t} 秒`,
    next: '下一题',
    result: '查看成绩单',
    tapHint: '点击空白处也可以继续',
    empty: '今天这个题组还没有题目',
  },
  ja: {
    count: (n, total) => `第 ${n} 問 / ${total}`,
    practice: ' · 練習（今日のルピーは受取済み）',
    seconds: (t) => `${t} 秒`,
    next: '次の問題',
    result: '結果を見る',
    tapHint: '空いているところをタップしても進めます',
    empty: '今日はこの出題セットに問題がありません',
    ok: ['ピンポーン！正解～', 'お見事！1ルピー獲得', 'ナビィ「Excellent!」', 'マスターソードがきらりと光った！'],
    okPlain: ['ピンポーン！正解～', 'ナビィ「Excellent!」', 'マスターソードがきらりと光った！'],
    ng: ['おっと、はずれ', 'コログがこっそり笑っている…', 'あと一歩だった', 'めげるな、勇者よ！'],
    evil: ['そ…それはガノンの選択肢では？', '魔王の気配がする……'],
    silly: ['ヤハハ！その選択肢はさすがにない', 'ハイラルの民もびっくり'],
  },
  en: {
    count: (n, total) => `Question ${n} / ${total}`,
    practice: ' · Practice (today’s Rupees claimed)',
    seconds: (t) => `${t} s`,
    next: 'Next',
    result: 'See results',
    tapHint: 'Tap any blank area to continue',
    empty: 'No questions in this set today',
    ok: ['Ding! Correct!', 'Nice! You got 1 Rupee', 'Navi says: Excellent!', 'The Master Sword gleams!'],
    okPlain: ['Ding! Correct!', 'Navi says: Excellent!', 'The Master Sword gleams!'],
    ng: ['Oops, not quite', 'A Korok is giggling nearby…', 'So close!', 'Keep at it, hero!'],
    evil: ['Th-that’s… Ganon’s answer, isn’t it?', 'I sense the Demon King in you…'],
    silly: ['Ya-ha-ha! That one’s way off', 'All of Hyrule is stunned'],
  },
}

export function ui(key, l = lang.value) {
  return (UI[l] || UI.zh)[key]
}
