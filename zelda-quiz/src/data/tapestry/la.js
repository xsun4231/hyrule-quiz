// 《织梦岛》挂毯
//   完整图 src/static/tapestry/la.webp：用 Gemini 按系列统一风格出的整张挂毯（Issue #11 评论里的提示词），
//     原图 Gemini_Generated_Image_3br9e9…jpeg，裁 (51,88)–(619,1451) 去掉画轴和墙，得到 568×1363
//   底图 src/static/tapestry/la_base.webp：从完整图生成的“没绣完”的挂毯，每块图案的位置只剩底布和一圈淡淡的刺绣底稿
//     生成脚本 art/tapestry/make_blank_base.py（读这个文件里的坐标），改了坐标要重新跑一遍
//
// 字段同 oot.js：id / title / fact / x y w h（百分比）/ unlock（题目 id，空 = 还没有对应的题）/ start（开局就点亮）

// @data TAPESTRY_LA —— 手改请保持一项一行
export const ITEMS = [
  { id: 'wreck', title: '暴风雨中的海难', fact: '林克遭遇海难，漂流到了柯霍林特岛。这一部里塞尔达公主、三角力量和海拉鲁都没有登场。', x: 33, y: 8, w: 34, h: 16.5, unlock: ['la01', 'la14'], start: true },
  { id: 'marin', title: '玛琳', fact: '在海滩上救起林克的是爱唱歌的女孩玛琳。林克醒来前，一开始还把她的声音误认成了塞尔达公主。', x: 11, y: 14.5, w: 15, h: 11.5, unlock: ['la04', 'la09'], start: true },
  { id: 'owl', title: '指路的猫头鹰', fact: '一路给林克指路的猫头鹰，其实是风之鱼灵魂的一部分，也是梦境的守护者。', x: 75, y: 16.5, w: 15, h: 10, unlock: ['la08'] },
  { id: 'instr', title: '八件乐器', fact: '要唤醒风之鱼，需要集齐 8 件乐器。', x: 31, y: 31, w: 37, h: 15, unlock: ['la03'] },
  { id: 'bowwow', title: '汪汪', fact: '村子里被拴着的「汪汪」，原本出自《超级马力欧》系列。', x: 8, y: 42, w: 25, h: 8, unlock: ['la05'] },
  { id: 'walrus', title: '挡路的海象', fact: '在动物村呼呼大睡、挡住去路的海象，最后是被玛琳的歌声叫醒的。', x: 66, y: 40.5, w: 27, h: 9, unlock: ['la11'] },
  { id: 'gull', title: '玛琳的愿望', fact: '玛琳想对风之鱼许愿：变成海鸥，飞遍世界唱歌给大家听。', x: 15, y: 55, w: 15, h: 5.5, unlock: ['la07'] },
  { id: 'egg', title: '山顶的蛋', fact: '风之鱼沉睡在山顶上一颗巨大的蛋里。', x: 28, y: 52, w: 43, h: 16.5, unlock: ['la10'] },
  { id: 'mural', title: '壁画的真相', fact: '整座柯霍林特岛，其实是风之鱼的一场梦。', x: 74, y: 59.5, w: 17, h: 9, unlock: ['la02'] },
  { id: 'nightmare', title: '影之梦魇', fact: '在蛋里，林克面对的最终敌人是会变形的影之梦魇。岛上的怪物都是梦魇造出来、阻止风之鱼醒来的。', x: 41, y: 70, w: 18, h: 6, unlock: ['la12'] },
  { id: 'whale', title: '风之鱼醒来', fact: '玛琳最喜欢唱的那首歌叫风之鱼之歌。风之鱼醒来，柯霍林特岛随着这场梦一起消失，林克在海上醒了过来。', x: 10, y: 76, w: 85, h: 15.5, unlock: ['la06'] },
]
// @data-end TAPESTRY_LA
