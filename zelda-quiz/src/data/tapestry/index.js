// 海拉鲁知识库：每部正作一张主题挂毯（只在小红书版使用，抖音版没有知识库）
//
// 挂毯上的每一块关联几道题，答对其中任意一道就点亮（答对记录见 utils/known.js）。
// 一部作品的挂毯做好后：完整图放 src/static/tapestry/<作品id>.webp，空白底图放 <作品id>_base.webp（两张同尺寸、对齐），
// 元素写在 ./<作品id>.js，再在下面 TAPESTRIES 里登记。
// 还没登记的作品在知识库里显示为「挂毯制作中」。开发进度见 GitHub 上标了「知识库」的 Issue。

import { ITEMS as OOT } from './oot.js'
import { ITEMS as WW } from './ww.js'
import { ITEMS as LOZ } from './loz.js'
import { ITEMS as ALTTP } from './alttp.js'
import { ITEMS as LA } from './la.js'
import { ITEMS as MM } from './mm.js'
import { ITEMS as OOS } from './oos.js'
import { ITEMS as OOA } from './ooa.js'
import { ITEMS as MC } from './mc.js'
import { ITEMS as TP } from './tp.js'
import { ITEMS as PH } from './ph.js'
import { ITEMS as ST } from './st.js'
import { ITEMS as SS } from './ss.js'
import { ITEMS as BOTW } from './botw.js'
import { ITEMS as TOTK } from './totk.js'

// name：'<作品id>'（全部点亮的完整图）或 '<作品id>_base'（一开始的空白底图）
export function tapestrySrc(name) {
  // #ifdef H5
  return `./static/tapestry/${name}.webp`
  // #endif
  // #ifndef H5
  return `/static/tapestry/${name}.webp`
  // #endif
}

// w / h：图片原始像素，页面按这个比例排版
export const TAPESTRIES = {
  oot: { w: 1080, h: 2470, items: OOT },
  ww: { w: 573, h: 1394, items: WW },
  loz: { w: 571, h: 1349, items: LOZ },
  alttp: { w: 551, h: 1351, items: ALTTP },
  la: { w: 568, h: 1363, items: LA },
  mm: { w: 534, h: 1301, items: MM },
  oos: { w: 564, h: 1367, items: OOS },
  ooa: { w: 565, h: 1368, items: OOA },
  mc: { w: 581, h: 1394, items: MC },
  tp: { w: 632, h: 1026, items: TP },
  ph: { w: 575, h: 1412, items: PH },
  st: { w: 567, h: 1394, items: ST },
  ss: { w: 568, h: 1416, items: SS },
  botw: { w: 647, h: 1511, items: BOTW },
  totk: { w: 576, h: 1404, items: TOTK },
}

export function tapestryOf(gameId) {
  const t = TAPESTRIES[gameId]
  return t ? Object.assign({ game: gameId, src: tapestrySrc(gameId), base: tapestrySrc(`${gameId}_base`) }, t) : null
}

// 题目 id → 它能点亮的挂毯元素（答题反馈里提示“点亮了挂毯上的某一块”）
const BY_QUESTION = {}
Object.keys(TAPESTRIES).forEach((g) => {
  TAPESTRIES[g].items.forEach((it) => {
    it.unlock.forEach((qid) => { (BY_QUESTION[qid] = BY_QUESTION[qid] || []).push({ game: g, item: it }) })
  })
})
export function itemsForQuestion(qid) {
  return BY_QUESTION[qid] || []
}
