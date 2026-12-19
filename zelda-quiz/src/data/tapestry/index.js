// 海拉鲁知识库：每部正作一张主题挂毯（只在小红书版使用，抖音版没有知识库）
//
// 挂毯上的每一块关联几道题，答对其中任意一道就点亮（答对记录见 utils/known.js）。
// 一部作品的挂毯做好后：完整图放 src/static/tapestry/<作品id>.webp，空白底图放 <作品id>_base.webp（两张同尺寸、对齐），
// 元素写在 ./<作品id>.js，再在下面 TAPESTRIES 里登记。
// 还没登记的作品在知识库里显示为「挂毯制作中」。开发进度见 GitHub 上标了「知识库」的 Issue。

import { ITEMS as OOT } from './oot.js'
import { ITEMS as WW } from './ww.js'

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
