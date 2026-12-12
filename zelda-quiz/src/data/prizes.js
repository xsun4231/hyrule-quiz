// 卢比兑换所的奖品（pages/shop）。只在小红书 / 小程序版使用，抖音版没有兑换页。
//
// 奖品 id 写成「类别:编号」，兑换记录按 id 存进钱包（utils/wallet.js 的 owned），
// 所以已经上架的奖品 id 不要改，改了玩家就会丢掉已兑换的那件。
// 新增一批奖品：在 BATCHES 里加一项；图片类奖品优先复用包里已有的素材，不要为兑换页单独加大图。

import { COVERS } from './assets.js'
import { gameLabel } from './games.js'

export function coverSrc(id) {
  // #ifdef H5
  return `./static/covers/${id}.webp`
  // #endif
  // #ifndef H5
  return `/static/covers/${id}.webp`
  // #endif
}

// 同一部作品有好几张时，名字后面标上「其二」「其三」以便区分
const NTH = ['', '其二', '其三', '其四', '其五']
function numbered(items) {
  const seen = {}
  return items.map((it) => {
    const n = (seen[it.name] = (seen[it.name] || 0) + 1)
    return n > 1 ? Object.assign({}, it, { name: `${it.name} ${NTH[n - 1] || n}` }) : it
  })
}

// 答题页的默认背景（纯色，不是图片）：排在奖品最前面，不用兑换，随时可以换回来
export const DEFAULT_BG = {
  id: 'bg:default',
  name: '默认背景',
  src: '',
  price: 0,
  free: true,
}

export const BATCHES = [
  {
    id: 'covers',
    name: '第一弹 · 历代封面',
    note: '收集塞尔达历代作品的封面图，兑换后可全屏欣赏、保存到相册，或设为答题页背景',
    // 封面库（assets.js 的 COVERS）里的每一张都上架，以后封面库新增的图片也会自动上架
    items: [DEFAULT_BG].concat(numbered(Object.keys(COVERS).map((key) => ({
      id: `cover:${key}`,
      name: COVERS[key].label || gameLabel(COVERS[key].game),
      src: coverSrc(key),
      price: 5,
    })))),
  },
]

export const PRIZES = BATCHES.flatMap((b) => b.items)
