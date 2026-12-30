// 《塞尔达传说》挂毯
//   完整图 src/static/tapestry/loz.webp：用 Gemini 按系列统一风格出的整张挂毯（Issue #8 评论里的提示词），
//     原图 Gemini_Generated_Image_xepi3m…jpeg，裁 (50,100)–(621,1449) 去掉画轴和墙，得到 571×1349
//   底图 src/static/tapestry/loz_base.webp：从完整图生成的“没绣完”的挂毯，每块图案的位置只剩底布和一圈淡淡的刺绣底稿
//     生成脚本 art/tapestry/make_blank_base.py（读这个文件里的坐标），改了坐标要重新跑一遍
//
// 字段同 oot.js：id / title / fact / x y w h（百分比）/ unlock（题目 id，空 = 还没有对应的题）/ start（开局就点亮）

// @data TAPESTRY_LOZ —— 手改请保持一项一行
export const ITEMS = [
  { id: 'impa', title: '英帕出城寻找勇者', fact: '塞尔达公主派乳母英帕偷偷溜出城去寻找勇者。英帕被加农的手下围住时，救下她的正是林克。', x: 32, y: 6.5, w: 36, h: 11, unlock: ['loz07'], start: true },
  { id: 'cave', title: '山洞里的老爷爷', fact: '「一个人去太危险了，带上这个！」林克在山洞里从老爷爷手上得到了木剑。其实不拿剑也能一路走到加农面前，只是打不倒他。', x: 7, y: 17.5, w: 34, h: 10.5, unlock: ['loz01', 'loz12'], start: true },
  { id: 'candle', title: '蓝色蜡烛', fact: '蓝色蜡烛除了照亮洞窟，还能烧掉灌木，找出藏起来的入口。', x: 65, y: 16.5, w: 25, h: 12, unlock: ['loz15'] },
  { id: 'triforce', title: '九座迷宫与智慧的三角力量', fact: '地上世界里藏着 9 座地下迷宫：8 座各藏一块智慧的三角力量碎片，第 9 座是加农的老巢。', x: 28, y: 32, w: 38, h: 21, unlock: ['loz02', 'loz13'] },
  { id: 'beam', title: '满血剑光', fact: '生命值全满时挥剑，剑会射出一道光束，这个设定后来在系列里沿用了很多次。', x: 7, y: 42, w: 21, h: 13, unlock: ['loz14'] },
  { id: 'deathmt', title: '死亡山', fact: '魔王加农盘踞在死亡山。', x: 68, y: 42, w: 24, h: 13, unlock: ['loz08'] },
  { id: 'arrow', title: '银之箭', fact: '藏在最后一座迷宫深处的银之箭，是给加农最后一击必须用的武器。', x: 33, y: 60, w: 31, h: 10, unlock: ['loz16'] },
  { id: 'ganon', title: '野猪魔王加农', fact: '初代的最终头目加农，是一头长着獠牙的野猪魔王。打倒他之后，林克救出了塞尔达公主。', x: 8, y: 76.5, w: 85, h: 16, unlock: ['loz06'] },
]
// @data-end TAPESTRY_LOZ
