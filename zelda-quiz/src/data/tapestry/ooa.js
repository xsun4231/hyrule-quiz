// 《不可思议的果实 时空之章》挂毯
//   完整图 src/static/tapestry/ooa.webp：用 Gemini 按系列统一风格出的整张挂毯（Issue #15 评论里的提示词），
//     原图 Gemini_Generated_Image_2lzf6a…jpeg，裁 (53,87)–(618,1455) 去掉画轴和墙，得到 565×1368
//   底图 src/static/tapestry/ooa_base.webp：从完整图生成的“没绣完”的挂毯，每块图案的位置只剩底布和一圈淡淡的刺绣底稿
//     生成脚本 art/tapestry/make_blank_base.py（读这个文件里的坐标），改了坐标要重新跑一遍
//
// 字段同 oot.js：id / title / fact / x y w h（百分比）/ unlock（题目 id，空 = 还没有对应的题）/ start（开局就点亮）

// @data TAPESTRY_OOA —— 手改请保持一项一行
export const ITEMS = [
  { id: 'nayru', title: '歌姬奈尔', fact: '《时空之章》的舞台叫拉布雷纳。被女巫维兰附身的歌姬是奈尔。', x: 33, y: 8, w: 37, h: 17, unlock: ['ooa04', 'ooa01'], start: true },
  { id: 'impa', title: '被附身的英帕', fact: '开场林克救下的英帕其实已被女巫维兰附身，借她的身体骗林克挪开了守护奈尔的结界。', x: 9, y: 8.5, w: 22, h: 16, unlock: ['ooa05'], start: true },
  { id: 'maku', title: '马库树', fact: '在《不可思议的果实》两作里，为林克指路的守护者都是马库树。', x: 66, y: 6.5, w: 26, h: 18.5, unlock: ['ooa08'] },
  { id: 'ambi', title: '安比女王', fact: '附身奈尔失败后，维兰又附身到了古代的安比女王身上。', x: 8, y: 31.5, w: 22, h: 16, unlock: ['ooa06'] },
  { id: 'harp', title: '时之竖琴', fact: '林克靠时之竖琴穿越古今，往返的「过去」和「现在」相隔 400 年。', x: 32, y: 31.5, w: 34, h: 15.5, unlock: ['ooa02', 'ooa10'] },
  { id: 'ralph', title: '拉尔夫的决心', fact: '奈尔的护卫拉尔夫明知安比是自己的祖先、她死了自己也会消失，还是冲去要刺杀被附身的女王。', x: 68, y: 33.5, w: 25, h: 13, unlock: ['ooa07'] },
  { id: 'essence', title: '时之精华', fact: '要打倒维兰，需要收集散落在不同时代的时之精华。', x: 9, y: 53.5, w: 26, h: 18, unlock: ['ooa09'] },
  { id: 'tower', title: '黑之塔', fact: '附身安比女王后，维兰逼百姓日夜赶工建造黑之塔。', x: 31, y: 53.5, w: 37, h: 16, unlock: ['ooa11'] },
  { id: 'veran', title: '黑之塔顶的维兰', fact: '林克登上黑之塔，把维兰从安比女王身上赶了出来，打倒了她。', x: 9, y: 75.5, w: 84, h: 17, unlock: ['ooa12'] },
]
// @data-end TAPESTRY_OOA
