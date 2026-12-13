// 塞尔达传说 正作（本传）系列作品表
//
// 收录范围：任天堂官方定义的主系列作品，按日本首发时间排序。
// 不收录外传与授权作品：海拉鲁无双系列、节奏海拉鲁、CD-i 三部曲、BS 塞尔达等。
// 《四支剑》原本附在 GBA 版《众神的三角力量》里，但有独立剧情，这里单独列出。
//
// 字段：
//   id        作品编号（题目、图片、主题都靠它归类，定下后不要改）
//   zh        常用中文名（有官方中文版的用官方译名，见 officialZh）
//   en        英文名（欧美版标题）
//   ja        日文名（日版标题）
//   year      日本首发年份
//   platform  首发平台
//   officialZh 是否已确认为任天堂官方中文译名（false 表示暂用玩家社区通用叫法，待核对）
//   remakes   重制 / 高清版（年份为首发年）
//   color     作品代表色，界面上的作品标签会用到
//
// 另有一个特殊编号 'series'：不属于某一部作品、横跨整个系列的内容
// （例如三角力量、大师之剑、卢比、心之容器）。

export const SERIES = 'series'

export const GAMES = [
  { id: 'loz', zh: '塞尔达传说', en: 'The Legend of Zelda', ja: 'ゼルダの伝説', year: 1986, platform: 'FC 磁碟机', officialZh: false, remakes: [], color: '#c9a227' },
  { id: 'aol', zh: '林克的冒险', en: 'Zelda II: The Adventure of Link', ja: 'リンクの冒険', year: 1987, platform: 'FC 磁碟机', officialZh: false, remakes: [], color: '#b0623a' },
  { id: 'alttp', zh: '众神的三角力量', en: 'A Link to the Past', ja: '神々のトライフォース', year: 1991, platform: '超级任天堂', officialZh: false, remakes: [], color: '#4f74c8' },
  { id: 'la', zh: '织梦岛', en: "Link's Awakening", ja: '夢をみる島', year: 1993, platform: 'Game Boy', officialZh: true, remakes: [{ name: '织梦岛（Switch 重制）', year: 2019 }], color: '#5aa0b8' },
  { id: 'oot', zh: '时之笛', en: 'Ocarina of Time', ja: '時のオカリナ', year: 1998, platform: '任天堂64', officialZh: false, remakes: [{ name: '时之笛 3D', year: 2011 }], color: '#3f8f4f' },
  { id: 'mm', zh: '姆吉拉的假面', en: "Majora's Mask", ja: 'ムジュラの仮面', year: 2000, platform: '任天堂64', officialZh: false, remakes: [{ name: '姆吉拉的假面 3D', year: 2015 }], color: '#8a4fb8' },
  { id: 'oos', zh: '不可思议的果实 大地之章', en: 'Oracle of Seasons', ja: 'ふしぎの木の実 大地の章', year: 2001, platform: 'Game Boy Color', officialZh: false, remakes: [], color: '#d08a2e' },
  { id: 'ooa', zh: '不可思议的果实 时空之章', en: 'Oracle of Ages', ja: 'ふしぎの木の実 時空の章', year: 2001, platform: 'Game Boy Color', officialZh: false, remakes: [], color: '#4a8ab5' },
  { id: 'fs', zh: '四支剑', en: 'Four Swords', ja: '4つの剣', year: 2002, platform: 'Game Boy Advance', officialZh: false, remakes: [], color: '#c84b4b' },
  { id: 'ww', zh: '风之杖', en: 'The Wind Waker', ja: '風のタクト', year: 2002, platform: 'NGC', officialZh: false, remakes: [{ name: '风之杖 HD', year: 2013 }], color: '#3a9ad9' },
  { id: 'fsa', zh: '四支剑+', en: 'Four Swords Adventures', ja: '4つの剣+', year: 2004, platform: 'NGC', officialZh: false, remakes: [], color: '#b5463a' },
  { id: 'mc', zh: '缩小帽', en: 'The Minish Cap', ja: 'ふしぎのぼうし', year: 2004, platform: 'Game Boy Advance', officialZh: false, remakes: [], color: '#6aa84f' },
  { id: 'tp', zh: '黄昏公主', en: 'Twilight Princess', ja: 'トワイライトプリンセス', year: 2006, platform: 'Wii / NGC', officialZh: false, remakes: [{ name: '黄昏公主 HD', year: 2016 }], color: '#5a5a7a' },
  { id: 'ph', zh: '梦幻沙漏', en: 'Phantom Hourglass', ja: '夢幻の砂時計', year: 2007, platform: 'NDS', officialZh: false, remakes: [], color: '#4aa3b5' },
  { id: 'st', zh: '大地的汽笛', en: 'Spirit Tracks', ja: '大地の汽笛', year: 2009, platform: 'NDS', officialZh: false, remakes: [], color: '#7a8a3a' },
  { id: 'ss', zh: '天空之剑', en: 'Skyward Sword', ja: 'スカイウォードソード', year: 2011, platform: 'Wii', officialZh: false, remakes: [{ name: '御天之剑 HD', year: 2021 }], color: '#6fa8dc' },
  { id: 'albw', zh: '众神的三角力量2', en: 'A Link Between Worlds', ja: '神々のトライフォース2', year: 2013, platform: '3DS', officialZh: false, remakes: [], color: '#8a6fb8' },
  { id: 'tfh', zh: '三角力量三剑客', en: 'Tri Force Heroes', ja: 'トライフォース3銃士', year: 2015, platform: '3DS', officialZh: false, remakes: [], color: '#d0628c' },
  { id: 'botw', zh: '旷野之息', en: 'Breath of the Wild', ja: 'ブレス オブ ザ ワイルド', year: 2017, platform: 'Switch / Wii U', officialZh: true, remakes: [{ name: 'Nintendo Switch 2 Edition', year: 2025 }], color: '#3fb0c0' },
  { id: 'totk', zh: '王国之泪', en: 'Tears of the Kingdom', ja: 'ティアーズ オブ ザ キングダム', year: 2023, platform: 'Switch', officialZh: true, remakes: [{ name: 'Nintendo Switch 2 Edition', year: 2025 }], color: '#4f9a6a' },
  { id: 'eow', zh: '智慧的再现', en: 'Echoes of Wisdom', ja: '知恵のかりもの', year: 2024, platform: 'Switch', officialZh: true, remakes: [], color: '#c8a0d8' },
]

const BY_ID = {}
GAMES.forEach((g) => { BY_ID[g.id] = g })

export const SERIES_INFO = { id: SERIES, zh: '系列通用', en: 'Series-wide', color: '#d9b45a' }

export function gameOf(id) {
  if (id === SERIES) return SERIES_INFO
  return BY_ID[id] || null
}

export function isGameId(id) {
  return id === SERIES || !!BY_ID[id]
}

// 显示用：带书名号的作品名，系列通用内容返回“系列通用”
export function gameLabel(id) {
  const g = gameOf(id)
  if (!g) return ''
  return g.id === SERIES ? g.zh : `《${g.zh}》`
}
