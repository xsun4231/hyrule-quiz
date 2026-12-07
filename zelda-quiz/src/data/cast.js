// 各部正作的主要角色（Q 版小头像）
//
// 图片：src/static/chars/cast/<id>.png（256×256 透明底），由 art/gen_cast.py 生成、art/cutout.py --cast 抠图。
// 答题反馈里会在“出自《X》”旁边放一个该作品的角色，按题目 id 固定挑选，同一道题每次看到的是同一个角色。
// 系列通用题用的是成绩单评价里的角色（src/static/chars/<id>.png）。
//
// name 带 * 的是暂未核对官方中文译名的叫法。

import { SERIES } from './games.js'

// @admin-data CAST —— 由数据管理子系统（npm run admin）读写，手改请保持一项一行
export const CAST = [
  // ---- 塞尔达传说 ----
  { id: 'link_loz', game: 'loz', name: '林克' },
  { id: 'ganon_loz', game: 'loz', name: '加农' },

  // ---- 林克的冒险 ----
  { id: 'dark_link', game: 'aol', name: '黑暗林克' },

  // ---- 众神的三角力量 ----
  { id: 'bunny_link', game: 'alttp', name: '兔子林克' },
  { id: 'agahnim', game: 'alttp', name: '阿格尼姆' },

  // ---- 织梦岛 ----
  { id: 'marin', game: 'la', name: '玛琳' },
  { id: 'link_la', game: 'la', name: '林克' },

  // ---- 时之笛 ----
  { id: 'saria', game: 'oot', name: '萨莉亚' },
  { id: 'sheik', game: 'oot', name: '希克' },
  { id: 'ruto', game: 'oot', name: '露托' },
  { id: 'navi', game: 'oot', name: '纳维' },

  // ---- 姆吉拉的假面 ----
  { id: 'skull_kid', game: 'mm', name: '骷髅小子' },
  { id: 'deku_link', game: 'mm', name: '德库林克' },
  { id: 'mask_salesman', game: 'mm', name: '幸福面具店老板' },

  // ---- 不可思议的果实 大地之章 ----
  { id: 'din', game: 'oos', name: '丁' },

  // ---- 不可思议的果实 时空之章 ----
  { id: 'nayru', game: 'ooa', name: '奈尔' },

  // ---- 四支剑 ----
  { id: 'vaati', game: 'fs', name: '瓦提' },

  // ---- 四支剑+ ----
  { id: 'four_links', game: 'fsa', name: '四个林克' },

  // ---- 风之杖 ----
  { id: 'toon_link', game: 'ww', name: '林克' },
  { id: 'tetra', game: 'ww', name: '泰特拉' },
  { id: 'aryll', game: 'ww', name: '亚莉尔' },

  // ---- 缩小帽 ----
  { id: 'ezlo', game: 'mc', name: '埃泽罗' },

  // ---- 黄昏公主 ----
  { id: 'midna', game: 'tp', name: '米多娜' },
  { id: 'wolf_link', game: 'tp', name: '狼林克' },

  // ---- 梦幻沙漏 ----
  { id: 'linebeck', game: 'ph', name: '林贝克船长' },

  // ---- 大地的汽笛 ----
  { id: 'zelda_st', game: 'st', name: '塞尔达' },

  // ---- 天空之剑 ----
  { id: 'fi', game: 'ss', name: '菲' },
  { id: 'ghirahim', game: 'ss', name: '吉拉希姆' },
  { id: 'zelda_ss', game: 'ss', name: '塞尔达' },

  // ---- 众神的三角力量2 ----
  { id: 'ravio', game: 'albw', name: '拉维奥' },
  { id: 'hilda', game: 'albw', name: '希尔达' },

  // ---- 三角力量三剑客 ----
  { id: 'totem_links', game: 'tfh', name: '图腾林克' },

  // ---- 旷野之息 ----
  { id: 'urbosa', game: 'botw', name: '乌尔波扎' },
  { id: 'sidon', game: 'botw', name: '希多' },
  { id: 'zelda_botw', game: 'botw', name: '塞尔达' },

  // ---- 王国之泪 ----
  { id: 'rauru', game: 'totk', name: '劳鲁' },
  { id: 'riju', game: 'totk', name: '露珠' },
  { id: 'tulin', game: 'totk', name: '谭林' },

  // ---- 智慧的再现 ----
  { id: 'zelda_eow', game: 'eow', name: '塞尔达' },
  { id: 'tri', game: 'eow', name: '托力' },
]
// @admin-data-end CAST

// 系列通用题：从这些评价角色里挑（图片在 static/chars/ 根目录）
const SERIES_CAST = [
  { id: 'zelda', name: '塞尔达公主' },
  { id: 'beedle', name: '贝德勒' },
  { id: 'korok', name: '克洛格' },
]

function pickBy(list, key) {
  let h = 0
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0
  return list[h % list.length]
}

function src(rel) {
  // #ifdef H5
  return `./static/chars/${rel}.png`
  // #endif
  // #ifndef H5
  return `/static/chars/${rel}.png`
  // #endif
}

// 给一道题挑一个出自同一作品的角色：{ name, image }；该作品没有角色时返回 null
export function castFor(game, questionId) {
  // 抖音版不放他人角色形象：整段不编译，返回 undefined
  // #ifndef H5-DOUYIN
  if (game === SERIES) {
    const c = pickBy(SERIES_CAST, questionId)
    return { name: c.name, image: src(c.id) }
  }
  const list = CAST.filter((c) => c.game === game)
  if (!list.length) return null
  const c = pickBy(list, questionId)
  return { name: c.name, image: src(`cast/${c.id}`) }
  // #endif
}
