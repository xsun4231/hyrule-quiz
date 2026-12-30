// 《天空之剑》挂毯
//   完整图 src/static/tapestry/ss.webp：用 Gemini 按系列统一风格出的整张挂毯（Issue #23 评论里的提示词），
//     原图 Gemini_Generated_Image_vnw9jv…jpeg，裁 (51,61)–(619,1477) 去掉画轴和墙，得到 568×1416
//   底图 src/static/tapestry/ss_base.webp：从完整图生成的“没绣完”的挂毯，每块图案的位置只剩底布和一圈淡淡的刺绣底稿
//     生成脚本 art/tapestry/make_blank_base.py（读这个文件里的坐标），改了坐标要重新跑一遍
//
// 字段同 oot.js：id / title / fact / x y w h（百分比）/ unlock（题目 id，空 = 还没有对应的题）/ start（开局就点亮）

// @data TAPESTRY_SS —— 手改请保持一项一行
export const ITEMS = [
  { id: 'legend', title: '女神像与天空岛', fact: '当年女神海利亚把幸存者和三角力量一起送上云端，这才有了天空岛洛夫特。', x: 36, y: 6.5, w: 30, h: 20.5, unlock: ['ss07'], start: true },
  { id: 'academy', title: '骑士学校校长', fact: '塞尔达的父亲盖波拉，是天空岛骑士学校的校长。', x: 71, y: 14, w: 18, h: 11, unlock: ['ss11'], start: true },
  { id: 'bird', title: '红色的洛夫特飞鸟', fact: '林克在天空中骑乘的大鸟叫洛夫特飞鸟。鸟人祭前，格鲁兹和他的两个跟班把林克那只红色的飞鸟藏了起来。', x: 8, y: 13, w: 28, h: 11, unlock: ['ss04', 'ss10'] },
  { id: 'race', title: '鸟人祭', fact: '天空岛一年一度的鸟人祭，要骑着洛夫特飞鸟抢夺一只鸟形雕像。', x: 14, y: 33, w: 14, h: 8, unlock: ['ss09'] },
  { id: 'zelda', title: '塞尔达与女神之歌', fact: '夺冠后，塞尔达把滑翔用的帆布交给林克，然后把他从女神像上推了下去。塞尔达是女神海利亚的转世；主题曲《女神之歌》其实是「塞尔达的摇篮曲」的倒放。', x: 36, y: 29, w: 31, h: 13.5, unlock: ['ss12', 'ss05', 'ss08', 'ss14'] },
  { id: 'tornado', title: '黑色龙卷风', fact: '塞尔达和林克一起飞行时，被一股黑色龙卷风卷到了云层下面的大地上。', x: 68, y: 31, w: 20, h: 10.5, unlock: ['ss13'] },
  { id: 'ghirahim', title: '魔族长吉拉希姆', fact: '自称「魔族长」、爱舔嘴唇的反派，是吉拉希姆。', x: 9, y: 46, w: 21, h: 14.5, unlock: ['ss03'] },
  { id: 'master', title: '菲与大师之剑的诞生', fact: '寄宿在女神之剑里的剑之精灵叫菲。女神之剑经过一次次淬炼，最后成了大师之剑。', x: 33, y: 45.5, w: 34, h: 16, unlock: ['ss02', 'ss01'] },
  { id: 'robot', title: '古代机器人', fact: '虽然是年表里最早的故事，这一部却出现了古代机器人，还有一家大型采矿公司。', x: 71, y: 49.5, w: 20, h: 11.5, unlock: ['ss15'] },
  { id: 'imprisoned', title: '封印之地的怪物', fact: '封印之地的坑底镇压着一头巨大的怪物，它一次次挣脱封印往上爬，林克要一次次把它压回去。', x: 26, y: 64.5, w: 51, h: 12, unlock: ['ss17'] },
  { id: 'demise', title: '终焉者的诅咒', fact: '魔王终焉者倒下前留下诅咒：他的憎恨会不断转生，永远纠缠女神的血脉和勇者的灵魂。', x: 9, y: 76, w: 84, h: 17.5, unlock: ['ss18'] },
]
// @data-end TAPESTRY_SS
