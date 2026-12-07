// 抖音「互动空间」版的题目处理（构建时生效，不改 src/data/questions.js）。
// 平台审核规范：不要出现「游戏」字样，不要出现英文。
// 标了 scope: 'out' 的游戏外题目一律不收，不用写进下面的表。
// DROP：答案或干扰项本身就是英文，没法改写的题，抖音版不收。
// REWRITE：[题目 id, 原文, 改写]，只在该题那一行里替换；对不上会直接报错，避免题库改了这里没跟上。

export const DROP = ['loz09', 'ww17']

export const REWRITE = [
  ['c01', 'Anju 是旅馆老板的独生女，她心心念念的', '旅馆老板的独生女（卡菲的未婚妻）心心念念的'],
  ['c03', '大鱼首领 Gyorg 太近', '大鱼首领太近'],
  ['c09', '巨大双头虫 Twinmold', '巨大的双头虫首领'],
  ['loz01', '游戏史上的名台词', '系列史上的名台词'],
  ['loz05', '第二轮冒险（Second Quest）', '第二轮冒险'],
  ['la01', '柯霍林特岛（Koholint）', '柯霍林特岛'],
  ['la05', '哪个游戏系列', '哪个系列'],
  ['c28', '首领 Goht 时', '首领时'],
  ['c30', 'Milk Bar（牛奶吧）', '牛奶吧'],
  ['fsa01', 'Game Boy Advance', '掌机'],
  ['fsa01', 'Wii 遥控器', '体感遥控器'],
  ['tp06', 'Wii 版里', '体感主机版里'],
  ['tp06', '挥 Wii 遥控器', '挥体感遥控器'],
  ['st05', 'DS 的麦克风', '掌机的麦克风'],
  ['ss06', 'Wii 版《天空之剑》', '最初版的《天空之剑》'],
  ['ss06', 'Wii MotionPlus 体感', '加强版体感遥控器'],
  ['tfh03', '联机合作的游戏', '联机合作的作品'],
  ['botw03', '本体游戏里', '本体里'],
  ['botw03', '加上 DLC 一共', '加上追加内容一共'],
]

export function applyDouyinQuestions(source) {
  const seen = new Set()
  const out = source.split('\n').map((line) => {
    const m = line.match(/^\s*\{ id: '([^']+)'/)
    if (!m) return line
    const id = m[1]
    // 游戏外的题（scope: 'out'）App 里本来就不出，这里直接去掉
    if (line.includes("scope: 'out'")) return ''
    if (DROP.includes(id)) {
      seen.add(id)
      return ''
    }
    for (const [qid, from, to] of REWRITE) {
      if (qid !== id) continue
      if (!line.includes(from)) throw new Error(`抖音题目改写失败：${id} 里找不到「${from}」`)
      line = line.replace(from, to)
      seen.add(id)
    }
    if (/游戏|[A-Za-z]{2,}/.test(textOf(line))) throw new Error(`抖音版题目 ${id} 仍有「游戏」或英文：${textOf(line)}`)
    return line
  })
  for (const id of [...DROP, ...REWRITE.map((r) => r[0])]) if (!seen.has(id)) throw new Error(`抖音题目表里的 ${id} 在题库里不存在`)
  return out.join('\n')
}

// 只看会显示的文字：题干、选项、解析
function textOf(line) {
  const at = line.indexOf(' q: ')
  return line.slice(at).replace(/ (q|options|answer|explain|vibe): /g, ' ').replace(/\{[^{}]*\}/g, '').replace(/\b(q|options|answer|explain|vibe)\b:?/g, '')
}
