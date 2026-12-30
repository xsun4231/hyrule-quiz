// 《王国之泪》挂毯
//   完整图 src/static/tapestry/totk.webp：用 Gemini 按系列统一风格出的整张挂毯（Issue #27 评论里的提示词），
//     原图 Gemini_Generated_Image_gaaxtz…jpeg，裁 (48,66)–(624,1470) 去掉画轴和墙，得到 576×1404
//   底图 src/static/tapestry/totk_base.webp：从完整图生成的“没绣完”的挂毯，每块图案的位置只剩底布和一圈淡淡的刺绣底稿
//     生成脚本 art/tapestry/make_blank_base.py（读这个文件里的坐标），改了坐标要重新跑一遍
//
// 字段同 oot.js：id / title / fact / x y w h（百分比）/ unlock（题目 id，空 = 还没有对应的题）/ start（开局就点亮）

// @data TAPESTRY_TOTK —— 手改请保持一项一行
export const ITEMS = [
  { id: 'dragon', title: '白龙', fact: '塞尔达吞下秘石之后，变成了白龙。', x: 9, y: 5, w: 85, h: 12, unlock: ['totk05'] },
  { id: 'steward', title: '始之空岛', fact: '在天空岛上把「普尔亚平板」交给林克的，是一台左纳乌族的机械人偶，它说平板是塞尔达托付给它的。', x: 10, y: 22.5, w: 22, h: 14, unlock: ['totk13'] },
  { id: 'castle', title: '升空的海拉鲁城', fact: '林克和塞尔达走进海拉鲁城地下，是为了调查让人生病的瘴气。复苏的魔王释放瘴气后，海拉鲁城被整座推上了天空。', x: 35, y: 22.5, w: 30, h: 15, unlock: ['totk08', 'totk11', 'totk18'] },
  { id: 'ultrahand', title: '究极手', fact: '林克最先获得的能力是究极手，能把物体粘在一起造车、造飞机。通天术能从天花板钻上去，倒转乾坤能让物体沿原来的轨迹倒着走。', x: 66, y: 24.5, w: 27, h: 9, unlock: ['totk14', 'totk01', 'totk02', 'totk07'] },
  { id: 'rauru', title: '初代国王劳鲁', fact: '劳鲁是海拉鲁王国的初代国王。林克的右臂，换成了劳鲁的手臂。', x: 9, y: 41, w: 23, h: 14.5, unlock: ['totk06', 'totk03'] },
  { id: 'zelda', title: '此为何处', fact: '跌进深坑的塞尔达，被一道光送到了遥远的过去。', x: 42, y: 40, w: 17, h: 15.5, unlock: ['totk12'] },
  { id: 'geoglyph', title: '地上画与龙之泪', fact: '在地下与那具干尸对峙时，大师之剑被瘴气侵蚀后碎裂了。', x: 66, y: 41, w: 27, h: 13, unlock: ['totk10'] },
  { id: 'fuse', title: '余料建造', fact: '余料建造能把素材或物品接到武器、盾和箭上，比如把魔物的角接在剑上，攻击力就高了。', x: 11, y: 59.5, w: 13, h: 12, unlock: ['totk17'] },
  { id: 'mummy', title: '苏醒的干尸', fact: '地下深处，一只发光的右手压着一具干尸。封印松动，干尸醒了过来。', x: 25, y: 59.5, w: 50, h: 11, unlock: ['totk21'], start: true },
  { id: 'root', title: '地底的根', fact: '和地表相比，本作新增了天空群岛和地底两大区域。在地底点亮巨大的树根能照亮周围一大片，路上还可以扔出会发光的花种子照明。', x: 75, y: 60, w: 15, h: 11, unlock: ['totk04', 'totk19', 'totk20'] },
  { id: 'mural', title: '地底的壁画', fact: '地底壁画让塞尔达想起王族起源的神话：王族最早来自海利亚人和从天而降的神（左纳乌族）的结合。', x: 35, y: 71, w: 30, h: 8.5, unlock: ['totk09'], start: true },
  { id: 'final', title: '魔王与黑龙', fact: '决战到最后，魔王加农多夫也吞下秘石，化作一条黑龙。', x: 9, y: 79, w: 85, h: 16, unlock: ['totk22'] },
]
// @data-end TAPESTRY_TOTK
