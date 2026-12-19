// 《众神的三角力量》挂毯
//   完整图 src/static/tapestry/alttp.webp：用 Gemini 按系列统一风格出的整张挂毯（Issue #10 评论里的提示词），
//     原图 Gemini_Generated_Image_y488ny…jpeg，裁 (60,104)–(611,1455) 去掉画轴和墙，得到 551×1351
//   底图 src/static/tapestry/alttp_base.webp：从完整图生成的“没绣完”的挂毯，每块图案的位置只剩底布和一圈淡淡的刺绣底稿
//     生成脚本 art/tapestry/make_blank_base.py（读这个文件里的坐标），改了坐标要重新跑一遍
//
// 字段同 oot.js：id / title / fact / x y w h（百分比）/ unlock（题目 id，空 = 还没有对应的题）/ start（开局就点亮）

// @data TAPESTRY_ALTTP —— 手改请保持一项一行
export const ITEMS = [
  { id: 'rain', title: '雨夜的求救', fact: '雨夜里，塞尔达公主通过心灵感应向林克求救。', x: 33, y: 9, w: 34, h: 13.5, unlock: ['alttp06'], start: true },
  { id: 'uncle', title: '叔叔的托付', fact: '林克的叔叔在城堡里身负重伤，把剑和盾交给了林克。', x: 6, y: 16, w: 30, h: 9.5, unlock: ['alttp07'], start: true },
  { id: 'sewer', title: '下水道与圣堂', fact: '救出塞尔达后，两人从城堡的下水道一路逃到了城堡北边的圣堂。', x: 68, y: 13, w: 24, h: 13, unlock: ['alttp08'] },
  { id: 'sword', title: '三个吊坠与大师之剑', fact: '拔出大师之剑之前，要先集齐力量、智慧、勇气三个吊坠。大师之剑就是在这一部里首次登场的。', x: 31, y: 30.5, w: 36, h: 16.5, unlock: ['alttp01', 'alttp04'] },
  { id: 'elder', title: '长老萨哈斯拉拉', fact: '长老萨哈斯拉拉说，能拔出大师之剑的勇者必须是海拉鲁骑士的后裔。', x: 10, y: 35, w: 19, h: 11.5, unlock: ['alttp09'] },
  { id: 'agahnim', title: '魔法师阿格尼姆', fact: '魔法师阿格尼姆用魔法平息了瘟疫和干旱，当上国王顾问后却架空了国王，挟持塞尔达、篡夺了王国。', x: 57, y: 32, w: 35, h: 14.5, unlock: ['alttp10', 'alttp03'] },
  { id: 'bunny', title: '暗之世界的兔子', fact: '没有月之珍珠就进入暗之世界，林克会变成一只粉色的兔子。暗之世界原本是圣域，被加农的邪念扭曲成了现在的样子。', x: 10, y: 50.5, w: 17, h: 13.5, unlock: ['alttp02', 'alttp11'] },
  { id: 'bat', title: '化作蝙蝠的加农', fact: '阿格尼姆第二次被打倒后，加农的灵魂变成一只蝙蝠，飞进了力量金字塔。', x: 30, y: 50, w: 37, h: 14, unlock: ['alttp12'] },
  { id: 'mirror', title: '魔法镜', fact: '在暗之世界里，用魔法镜可以随时回到光之世界。', x: 73, y: 50.5, w: 19, h: 14, unlock: ['alttp15'] },
  { id: 'maidens', title: '七位少女', fact: '林克要在暗之世界救出 7 位贤者的后代少女。当年封印战争中，海拉鲁骑士拼死保护七贤者完成封印，林克正是骑士的后代。', x: 10, y: 69, w: 82, h: 10, unlock: ['alttp05', 'alttp14'] },
  { id: 'ganon', title: '银之箭的最后一击', fact: '要给加农最后一击，除了大师之剑还需要银之箭。', x: 9, y: 79, w: 83, h: 13.5, unlock: ['alttp13'] },
]
// @data-end TAPESTRY_ALTTP
