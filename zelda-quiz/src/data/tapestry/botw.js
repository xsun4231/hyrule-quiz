// 《旷野之息》挂毯
//   完整图 src/static/tapestry/botw.webp：用 Gemini 按系列统一风格出的整张挂毯（Issue #26 评论里的提示词），
//     原图 Gemini_Generated_Image_3dovac…jpeg，裁 (12,14)–(659,1525) 去掉画轴和墙，得到 647×1511
//   底图 src/static/tapestry/botw_base.webp：从完整图生成的“没绣完”的挂毯，每块图案的位置只剩底布和一圈淡淡的刺绣底稿
//     生成脚本 art/tapestry/make_blank_base.py（读这个文件里的坐标），改了坐标要重新跑一遍
//
// 字段同 oot.js：id / title / fact / x y w h（百分比）/ unlock（题目 id，空 = 还没有对应的题）/ start（开局就点亮）

// @data TAPESTRY_BOTW —— 手改请保持一项一行
export const ITEMS = [
  { id: 'wake', title: '复苏神庙', fact: '林克在复苏神庙醒来时，已经沉睡了 100 年。', x: 33, y: 14.5, w: 33, h: 11, unlock: ['botw01'], start: true },
  { id: 'oldman', title: '初始台地的老人', fact: '神秘老人要林克拿四座神庙的试炼之证来换滑翔伞。他的真实身份是海拉鲁国王罗姆的亡灵，也就是塞尔达的父亲。', x: 8, y: 8, w: 24, h: 12, unlock: ['botw10', 'botw11'], start: true },
  { id: 'temple', title: '时之神殿', fact: '在初始台地的时之神殿里，林克从神秘老人那里听到了 100 年前的往事。', x: 71, y: 7, w: 22, h: 12.5, unlock: ['botw27'] },
  { id: 'purah', title: '普尔亚', fact: '普尔亚明明年纪很大却像个小孩，因为返老还童的实验做过头了。', x: 9, y: 23, w: 22, h: 10, unlock: ['botw08'] },
  { id: 'slate', title: '希卡石板', fact: '磁力吸附、制冰、放炸弹，靠的都是希卡石板。', x: 36, y: 21, w: 26, h: 12, unlock: ['botw05'], start: true },
  { id: 'goddess', title: '女神像与神庙', fact: '本体里一共有 120 座神庙，加上 DLC 是 136 座。', x: 70, y: 22, w: 22, h: 11, unlock: ['botw03'] },
  { id: 'stable', title: '马宿', fact: '驯服的野马，要到马宿登记成自己的马。', x: 7, y: 37, w: 25, h: 11.5, unlock: ['botw25'] },
  { id: 'deku', title: '德库树与克洛格', fact: '克洛格的种子一共有 900 颗。', x: 32, y: 33, w: 35, h: 13.5, unlock: ['botw02'] },
  { id: 'kass', title: '吟游诗人卡西瓦', fact: '利特族的吟游诗人卡西瓦，一直在替师傅补完那首没写完的英杰之诗。', x: 72, y: 37.5, w: 20, h: 10.5, unlock: ['botw28'] },
  { id: 'mipha', title: '英杰米法', fact: '佐拉族公主米法驾驶的是象形的神兽瓦·露塔；她的英杰之力会在林克倒下时恢复他的生命。', x: 23, y: 51, w: 21, h: 9, unlock: ['botw26', 'botw06'] },
  { id: 'daruk', title: '英杰达尔克尔', fact: '鼓隆族英杰达尔克尔驾驶蜥蜴形的神兽瓦·鲁达尼亚，他的英杰之力是一层护盾。', x: 56, y: 51, w: 21, h: 9, unlock: ['botw29'] },
  { id: 'eye', title: '四英杰与神兽', fact: '100 年前被选为英杰、驾驶四头神兽的是米法、达尔克尔、力巴尔和乌尔波扎。', x: 41, y: 56.5, w: 18, h: 9.5, unlock: ['botw13', 'botw09', 'botw18'] },
  { id: 'revali', title: '英杰力巴尔', fact: '力巴尔的英杰之力，能让林克乘着上升气流高高跃起。', x: 23, y: 61, w: 21, h: 9, unlock: ['botw07'] },
  { id: 'urbosa', title: '英杰乌尔波扎', fact: '格鲁德族族长乌尔波扎驾驶骆驼形的神兽瓦·娜波力斯，她的英杰之力是召唤雷电。', x: 56, y: 61, w: 21, h: 9, unlock: ['botw30', 'botw31'] },
  { id: 'yiga', title: '依盖队', fact: '塞尔达在沙漠里被依盖队追杀，千钧一发时林克赶到，一剑拦下了刺客。', x: 6, y: 53, w: 17, h: 11, unlock: ['botw32'] },
  { id: 'guardian', title: '守护者', fact: '守护者发射光线之前，会有一道红色的瞄准光锁定林克。神兽和守护者最早是一万年前造出来对付灾厄加农的。', x: 76, y: 53, w: 18, h: 10.5, unlock: ['botw22', 'botw12'] },
  { id: 'trident', title: '一击必杀之剑', fact: '解放四头神兽后，林克回到初始台地接受新的试炼：握着这把剑能一击打倒敌人，可自己挨一下也会倒下。', x: 9, y: 72, w: 22, h: 9, unlock: ['botw33'] },
  { id: 'princess', title: '静谧公主', fact: '塞尔达最喜欢的花叫静谧公主，这种濒临灭绝的花只有在野外才开得好。', x: 37, y: 73, w: 25, h: 8.5, unlock: ['botw34'] },
  { id: 'cycle', title: '大师摩托零式', fact: '通过全部试炼的奖励，是一辆可以在海拉鲁到处骑的摩托：大师摩托零式。', x: 67, y: 72, w: 26, h: 9, unlock: ['botw35'] },
  { id: 'ganon', title: '灾厄加农', fact: '100 年前让海拉鲁覆灭的是灾厄加农。林克沉睡期间，塞尔达公主一直在海拉鲁城里用封印之力独自压制着它。离开初始台地后马上就可以去挑战它。', x: 6, y: 81, w: 88, h: 13.5, unlock: ['botw04', 'botw14', 'botw19'] },
]
// @data-end TAPESTRY_BOTW
