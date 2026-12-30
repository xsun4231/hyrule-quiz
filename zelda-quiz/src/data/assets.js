// 素材按作品归类（题目的归类直接写在 questions.js 每道题的 game 字段里）
//
// game  主要出自哪部作品，取 games.js 里的 id；横跨系列的写 'series'
// also  也出现在哪些作品里（可选，只作参考，不影响逻辑）
// note  归类理由
//
// 新增图片 / 主题时在这里登记；运行 `npm run catalog` 会检查有没有漏登、写错作品编号，
// 并生成 docs/素材归类.md 总览。

// Q 版角色形象：src/static/chars/<id>.png（id 与 utils/persona.js 一致）
// @admin-data CHARACTERS —— 由数据管理子系统（npm run admin）读写，手改请保持一项一行
export const CHARACTERS = {
  hero: { game: 'oot', note: '成年林克 + 时之笛造型（绿帽、海利亚盾）' },
  zelda: { game: 'series', also: ['oot', 'alttp', 'albw'], note: '粉色礼服公主，不特定于某一部' },
  ganon: { game: 'oot', also: ['ww', 'tp', 'totk'], note: '加农多夫以人形登场始于时之笛' },
  korok: { game: 'botw', also: ['ww', 'totk'], note: '形象为旷野之息版（首登风之杖）' },
  revali: { game: 'botw', note: '四英杰之一' },
  purah: { game: 'totk', also: ['botw'], note: '生成时用的是王国之泪造型' },
  awake: { game: 'botw', note: '复苏神庙醒来的林克' },
  daruk: { game: 'botw', note: '四英杰之一' },
  mipha: { game: 'botw', note: '四英杰之一' },
  bokoblin: { game: 'botw', also: ['ww', 'tp', 'ss', 'totk'], note: '形象为旷野之息版（首登风之杖）' },
  paya: { game: 'botw', also: ['totk'], note: '卡卡利科村' },
  beedle: { game: 'series', also: ['ww', 'mc', 'ph', 'ss', 'botw', 'totk'], note: '旅行商人，多作登场（首登风之杖）' },
}
// @admin-data-end CHARACTERS

// 成绩单主题：utils/card.js 的 THEMES
// @admin-data CARD_THEMES —— 由数据管理子系统（npm run admin）读写，手改请保持一项一行
export const CARD_THEMES = {
  parchment: { game: 'series', note: '冒险手札：通用的羊皮纸冒险日志' },
  sheikah: { game: 'botw', also: ['totk'], note: '希卡之石 / 希卡科技的蓝色光纹' },
  forest: { game: 'oot', note: '森之金：迷失森林与森林神殿的绿金配色' },
}
// @admin-data-end CARD_THEMES

// 界面图标：src/static/icons/<name>.svg
// @admin-data ICONS —— 由数据管理子系统（npm run admin）读写，手改请保持一项一行
export const ICONS = {
  heart: { game: 'series', note: '心之容器' },
  'heart-empty': { game: 'series', note: '心之容器（空）' },
  'heart-broken': { game: 'series', note: '心之容器（答错）' },
  'heart-cur': { game: 'series', note: '心之容器（当前题）' },
  rupee: { game: 'series', note: '绿卢比' },
  leaf: { game: 'botw', also: ['ww', 'totk'], note: '克洛格的叶子' },
  fairy: { game: 'oot', also: ['series'], note: '妖精，致敬纳维' },
  sparkle: { game: 'series', note: '通用闪光' },
  clock: { game: 'series', note: '答题计时' },
  triforce: { game: 'series', note: '三角力量纹章（首页开始按钮）' },
  book: { game: 'series', note: '摊开的书（知识库入口）' },
}
// @admin-data-end ICONS

// 题组：questions.js 的 SETS（一个题组可以跨多部作品）
// @admin-data QUESTION_SETS —— 由数据管理子系统（npm run admin）读写，手改请保持一项一行
export const QUESTION_SETS = {
  anniv40: { game: 'series', note: '40 周年卡包：跨整个系列' },
  oot: { game: 'oot', note: '时之笛检定' },
  works: { game: 'series', note: '各部正作的题；「正作巡礼」模式每部抽一道' },
}
// @admin-data-end QUESTION_SETS

// 各作品的角色小头像（答题反馈里“出自《X》”旁边）在 src/data/cast.js 登记，
// 那里的每一项本身就带 game，图片在 src/static/chars/cast/<id>.png。

// 封面动态背景：src/static/covers/<id>.webp（竖图，WebP 压缩；铺满屏幕时按 aspectFill 居中裁切）
// 每次打开小程序都会把这里的全部封面打乱顺序轮播（见 pages/index/index.vue），这里的顺序不影响播放。
// 新增图片时在这里登记，`npm run catalog` 会检查文件和登记是否一致。
// label 可选：轮播时显示的说明文字，不写就用作品名。
// 已下架的封面（key 不要再用，2026-12-13 下架）：links（历代林克拼贴，Nintendo Today 的兑换图）、
// botw（林克站在岩石上远眺海拉鲁）、oot_tree（少年林克仰望德库树）、totk（林克在空岛边缘）。
// 下架的封面兑换所不再显示，玩家当初花的卢比会自动退回（见 utils/wallet.js 的 refresh）。
export const COVERS = {
  oot: { game: 'oot', note: '少年林克与纳维走在森林小径' },
  ss: { game: 'ss', note: '林克骑着洛夫特飞鸟' },
  // 以下 20 张取自任天堂日本官网「塞尔达传说 历代作品」图库，每部作品一张
  loz: { game: 'loz', note: '林克手持盾牌站在海拉鲁地图前' },
  aol: { game: 'aol', note: '林克持剑盾，背后是夕阳下的宫殿' },
  alttp: { game: 'alttp', note: '迷失森林里插在台座上的大师之剑' },
  la: { game: 'la', note: '林克与科霍林特岛的居民' },
  oot_poster: { game: 'oot', note: '少年与成年林克、塞尔达、加农多夫群像' },
  mm: { game: 'mm', note: '月亮下骑着艾波娜的林克与面具们' },
  oracle: { game: 'oos', also: ['ooa'], label: '《不可思议的果实》', note: '林克手持季节之杖，背后是奈尔' },
  ww: { game: 'ww', note: '卡通林克与海贼船上的伙伴' },
  fs: { game: 'fs', note: '森林中的四支剑台座' },
  fsa: { game: 'fsa', note: '四位林克被敌军包围' },
  mc: { game: 'mc', note: '林克、帽子先生与米尼休族' },
  tp: { game: 'tp', note: '被黄昏侵蚀的林克' },
  ph: { game: 'ph', note: '林克与船长乘船出海' },
  st: { game: 'st', note: '林克驾驶灵魂列车，塞尔达坐在车顶' },
  ss_poster: { game: 'ss', note: '林克高举天空之剑，身旁是法伊与基拉希姆' },
  albw: { game: 'albw', note: '森林光柱中的大师之剑与壁画林克' },
  tfh: { game: 'tfh', note: '三位林克在图腾雕像前' },
  botw_poster: { game: 'botw', note: '林克在山崖上眺望朝阳' },
  totk_poster: { game: 'totk', note: '林克站在空岛上' },
  eow: { game: 'eow', note: '塞尔达挥动三角杖，林克在后方' },
}
