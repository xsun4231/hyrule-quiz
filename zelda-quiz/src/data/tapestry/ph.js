// 《梦幻沙漏》挂毯
//   完整图 src/static/tapestry/ph.webp：用 Gemini 按系列统一风格出的整张挂毯（Issue #21 评论里的提示词），
//     原图 Gemini_Generated_Image_iuk4ch…jpeg，裁 (48,66)–(623,1478) 去掉画轴和墙，得到 575×1412
//   底图 src/static/tapestry/ph_base.webp：从完整图生成的“没绣完”的挂毯，每块图案的位置只剩底布和一圈淡淡的刺绣底稿
//     生成脚本 art/tapestry/make_blank_base.py（读这个文件里的坐标），改了坐标要重新跑一遍
//
// 字段同 oot.js：id / title / fact / x y w h（百分比）/ unlock（题目 id，空 = 还没有对应的题）/ start（开局就点亮）

// @data TAPESTRY_PH —— 手改请保持一项一行
export const ITEMS = [
  { id: 'ghost', title: '幽灵船', fact: '《风之杖》的故事之后，泰特拉登上传说中的幽灵船，就此消失。', x: 34, y: 7, w: 37, h: 15.5, unlock: ['ph05', 'ph01'], start: true },
  { id: 'ciela', title: '沙滩上的西艾拉', fact: '被冲上小岛的林克，是被一只失去记忆的妖精西艾拉叫醒的，从此她一路陪着林克。', x: 7, y: 17.5, w: 35, h: 11, unlock: ['ph15'], start: true },
  { id: 'linebeck', title: '林贝克船长', fact: '载着林克出海的，是胆小又贪财的林贝克船长。', x: 65, y: 15.5, w: 27, h: 13, unlock: ['ph04'] },
  { id: 'temple', title: '海王神殿与沙漏', fact: '名字里的那个沙漏，能让林克在海王神殿里限时行动。回到海盗船上，大家都说才过了十分钟，但林克手里还拿着空沙漏。', x: 33, y: 31.5, w: 34, h: 19.5, unlock: ['ph03', 'ph12'] },
  { id: 'chart', title: '画出来的航线', fact: '本作主要用触控笔操作，开船出海时，航线要用触控笔在海图上画出来。', x: 7, y: 40, w: 25, h: 11, unlock: ['ph02', 'ph14'] },
  { id: 'oshus', title: '海之王', fact: '收留林克的老人欧修斯，真实身份是海之王，一头巨大的鲸鱼。', x: 67, y: 38, w: 25, h: 14.5, unlock: ['ph07'] },
  { id: 'sword', title: '幻影之剑', fact: '能打倒贝拉姆的幻影之剑，是用三种纯净的稀有金属锻造的。', x: 33, y: 55, w: 41, h: 12, unlock: ['ph10'] },
  { id: 'statue', title: '石像泰特拉', fact: '林克在幽灵船上找到泰特拉时，她已经变成了一座石像。', x: 12, y: 59, w: 18, h: 11.5, unlock: ['ph09'] },
  { id: 'bellum', title: '贝拉姆', fact: '吞噬生命力、操纵幽灵船的元凶是贝拉姆。失忆的妖精西艾拉其实是勇气之精灵，正是被它袭击后才失去记忆的。一心想要财宝的林贝克，最后向海王许的愿望却是把他的船还给他。', x: 9, y: 75, w: 83, h: 18, unlock: ['ph08', 'ph06', 'ph11'] },
]
// @data-end TAPESTRY_PH
