// 《大地的汽笛》挂毯
//   完整图 src/static/tapestry/st.webp：用 Gemini 按系列统一风格出的整张挂毯（Issue #22 评论里的提示词），
//     原图 Gemini_Generated_Image_uz1t8l…jpeg，裁 (52,74)–(619,1468) 去掉画轴和墙，得到 567×1394
//   底图 src/static/tapestry/st_base.webp：从完整图生成的“没绣完”的挂毯，每块图案的位置只剩底布和一圈淡淡的刺绣底稿
//     生成脚本 art/tapestry/make_blank_base.py（读这个文件里的坐标），改了坐标要重新跑一遍
//
// 字段同 oot.js：id / title / fact / x y w h（百分比）/ unlock（题目 id，空 = 还没有对应的题）/ start（开局就点亮）

// @data TAPESTRY_ST —— 手改请保持一项一行
export const ITEMS = [
  { id: 'train', title: '火车司机学徒', fact: '新海拉鲁王国是泰特拉建立的，故事发生在建国一百年后。林克是火车司机学徒，火车就是他的主要交通工具。', x: 31, y: 7, w: 41, h: 15.5, unlock: ['st06', 'st13', 'st01'], start: true },
  { id: 'engineer', title: '师傅阿方佐', fact: '把林克培养成火车司机的师傅是阿方佐。', x: 10, y: 10.5, w: 19, h: 11, unlock: ['st02'], start: true },
  { id: 'ceremony', title: '授证仪式', fact: '塞尔达公主亲手把皇家火车司机证书颁给林克，还偷偷塞给他一张纸条，说自己怀疑宰相柯尔。', x: 71, y: 11.5, w: 19, h: 9, unlock: ['st07'] },
  { id: 'tower', title: '灵魂之塔与铁轨', fact: '遍布大地的灵魂铁轨，都是从灵魂之塔延伸出来的。', x: 29, y: 28.5, w: 42, h: 17, unlock: ['st09'] },
  { id: 'anjean', title: '安吉恩', fact: '在灵魂之塔帮助林克和塞尔达的老婆婆安吉恩，是罗克莫族。', x: 11, y: 32.5, w: 18, h: 9, unlock: ['st10'] },
  { id: 'flute', title: '灵魂之笛', fact: '乐器「灵魂之笛」要对着 DS 的麦克风吹气来演奏。', x: 72, y: 31.5, w: 18, h: 10, unlock: ['st05'] },
  { id: 'phantom', title: '塞尔达的灵魂与幻影骑士', fact: '塞尔达的身体被夺走后，她以灵魂的形态陪着林克冒险，还能附身在幻影骑士的盔甲上和林克一起战斗。', x: 36, y: 50.5, w: 33, h: 17, unlock: ['st03', 'st04'] },
  { id: 'cole', title: '宰相柯尔', fact: '宰相柯尔想复活的魔王，是马拉德斯。', x: 13, y: 52, w: 17, h: 13, unlock: ['st08'] },
  { id: 'byrne', title: '巴恩', fact: '柯尔的助手巴恩求魔王赐他力量，魔王却嫌他曾侍奉过精灵，一下把他打晕了。', x: 71, y: 52, w: 19, h: 13, unlock: ['st12'] },
  { id: 'bow', title: '光之弓', fact: '光之弓能把灵魂从身体里分离出来，而魔王马拉德斯正占据着塞尔达的身体。', x: 30, y: 70.5, w: 42, h: 9.5, unlock: ['st11'] },
  { id: 'final', title: '两个人的决战', fact: '塞尔达夺回身体后，和林克一起握住剑，合力给了魔王最后一击。', x: 9, y: 80.5, w: 84, h: 13, unlock: ['st15'] },
]
// @data-end TAPESTRY_ST
