// 《黄昏公主》挂毯
//   完整图 src/static/tapestry/tp.webp：用 Gemini 按系列统一风格出的整张挂毯（Issue #20 评论里的提示词），
//     原图 Gemini_Generated_Image_d76z0v…jpeg，裁 (62,157)–(694,1183) 去掉画轴和墙，得到 632×1026
//   底图 src/static/tapestry/tp_base.webp：从完整图生成的“没绣完”的挂毯，每块图案的位置只剩底布和一圈淡淡的刺绣底稿
//     生成脚本 art/tapestry/make_blank_base.py（读这个文件里的坐标），改了坐标要重新跑一遍
//
// 字段同 oot.js：id / title / fact / x y w h（百分比）/ unlock（题目 id，空 = 还没有对应的题）/ start（开局就点亮）

// @data TAPESTRY_TP —— 手改请保持一项一行
export const ITEMS = [
  { id: 'ranch', title: '托亚尔村的牧场帮工', fact: '故事开始时，林克在托亚尔村当牧场帮工。', x: 36, y: 7, w: 30, h: 16.5, unlock: ['tp05'], start: true },
  { id: 'ilia', title: '伊莉雅', fact: '林克的青梅竹马伊莉雅是托亚尔村村长的女儿，她发现艾波娜腿受了伤，还狠狠数落了林克一顿。', x: 10, y: 9, w: 26, h: 15, unlock: ['tp08'], start: true },
  { id: 'rusl', title: '鲁斯尔的委托', fact: '林克的师傅鲁斯尔托他替自己把礼物送去献给海拉鲁王室。', x: 65, y: 9, w: 24, h: 15, unlock: ['tp07'], start: true },
  { id: 'wolf', title: '狼林克与米多娜', fact: '林克被拉进黄昏之墙，手背上的三角力量纹章亮了起来。在黄昏领域里他会变成狼，能听懂动物说话。骑在狼背上、爱捉弄人的小鬼叫米多娜。', x: 33, y: 24.5, w: 36, h: 19, unlock: ['tp09', 'tp01', 'tp16', 'tp02'] },
  { id: 'spirit', title: '光之精灵与光之泪', fact: '要驱散各地的黄昏，林克得帮光之精灵找回被黑暗之虫偷走的光之泪。', x: 10, y: 28, w: 22, h: 13.5, unlock: ['tp10'] },
  { id: 'goron', title: '鼓隆族的相扑', fact: '村长波教林克相扑，好去赢得鼓隆族的信任，比完还把家里的铁靴送给了他。', x: 64, y: 29.5, w: 25, h: 12.5, unlock: ['tp12'] },
  { id: 'sword', title: '圣之森林的大师之剑', fact: '林克被赞特的诅咒困在狼的样子里，直到在森林深处拔出大师之剑才变回人形。', x: 33, y: 44.5, w: 36, h: 17, unlock: ['tp19'] },
  { id: 'rutela', title: '女王露泰拉的托付', fact: '已被影之魔物杀害的佐拉女王露泰拉，以幽灵之身拜托林克去救她的儿子拉利斯王子。冰封的佐拉领地，是靠从死亡山运来的一块火山岩解冻的。', x: 10, y: 47, w: 22, h: 14, unlock: ['tp14', 'tp13'] },
  { id: 'fused', title: '影之结晶', fact: '米多娜要林克帮她收集的「影之结晶」一共有 3 块。', x: 66, y: 48.5, w: 22, h: 11.5, unlock: ['tp11'] },
  { id: 'zant', title: '黄昏之王赞特', fact: '篡夺黄昏王位的「黄昏之王」是赞特。', x: 13, y: 62.5, w: 18, h: 17, unlock: ['tp04'] },
  { id: 'mirror', title: '黄昏之镜', fact: '黄昏族的祖先，原本是企图用魔力统治圣域、被放逐的入侵者。临别时，米多娜亲手打碎了连接两个世界的黄昏之镜。', x: 37, y: 62.5, w: 24, h: 17, unlock: ['tp15'] },
  { id: 'princess', title: '黄昏的公主', fact: '米多娜的真实身份，是黄昏族的公主。', x: 68, y: 62.5, w: 22, h: 17, unlock: ['tp03'] },
  { id: 'ganon', title: '加农多夫', fact: '在赞特背后借给他力量的是加农多夫，林克最后在海拉鲁平原上与他一剑定胜负。', x: 9, y: 81, w: 82, h: 17, unlock: ['tp20'] },
]
// @data-end TAPESTRY_TP
