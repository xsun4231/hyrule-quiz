// 《不可思议的果实 大地之章》挂毯
//   完整图 src/static/tapestry/oos.webp：用 Gemini 按系列统一风格出的整张挂毯（Issue #14 评论里的提示词），
//     原图 Gemini_Generated_Image_xapuis…jpeg，裁 (54,87)–(618,1454) 去掉画轴和墙，得到 564×1367
//   底图 src/static/tapestry/oos_base.webp：从完整图生成的“没绣完”的挂毯，每块图案的位置只剩底布和一圈淡淡的刺绣底稿
//     生成脚本 art/tapestry/make_blank_base.py（读这个文件里的坐标），改了坐标要重新跑一遍
//
// 字段同 oot.js：id / title / fact / x y w h（百分比）/ unlock（题目 id，空 = 还没有对应的题）/ start（开局就点亮）

// @data TAPESTRY_OOS —— 手改请保持一项一行
export const ITEMS = [
  { id: 'din', title: '舞者丁', fact: '《大地之章》的舞台叫霍罗德拉姆，林克在这里遇到了舞者丁。', x: 36, y: 5.5, w: 30, h: 19.5, unlock: ['oos04'], start: true },
  { id: 'maku', title: '马库树', fact: '在《不可思议的果实》两作里，为林克指路的守护者都是马库树。', x: 7, y: 13.5, w: 30, h: 15, unlock: ['ooa08'] },
  { id: 'onox', title: '将军欧尼克斯', fact: '舞者丁被将军欧尼克斯掳走了。', x: 61, y: 14.5, w: 30, h: 14, unlock: ['oos02'] },
  { id: 'rod', title: '四季之杖', fact: '林克用四季之杖切换春夏秋冬，刚拿到时只能切换到冬天。', x: 33, y: 32.5, w: 33, h: 16.5, unlock: ['oos01', 'oos07'] },
  { id: 'subrosia', title: '苏布罗西亚人', fact: '地底世界苏布罗西亚的居民，平时总把脸藏在兜帽底下。', x: 9, y: 41, w: 27, h: 10, unlock: ['oos12'] },
  { id: 'temple', title: '沉没的四季神殿', fact: '四季神殿沉到了地底满是岩浆的苏布罗西亚。', x: 67, y: 41.5, w: 25, h: 9, unlock: ['oos05'] },
  { id: 'essence', title: '大自然的精华', fact: '要攻进欧尼克斯的要塞，需要集齐 8 个大自然的精华。', x: 28, y: 56.5, w: 42, h: 12, unlock: ['oos06'] },
  { id: 'animal', title: '动物伙伴', fact: '可以陪林克冒险的动物伙伴有好几位，选谁会改变某个地区的地形和玩法。', x: 7, y: 63, w: 34, h: 11, unlock: ['oos09'] },
  { id: 'flame', title: '破坏之火', fact: '两作连动通关后才会揭晓：暗中点燃「破坏之火」「悲伤之火」的幕后黑手，想复活的是加农。', x: 68, y: 63.5, w: 19, h: 10.5, unlock: ['oos11'] },
  { id: 'dragon', title: '邪龙欧尼克斯', fact: '将军欧尼克斯被打倒后，露出了真身：一条邪龙。', x: 9, y: 78.5, w: 85, h: 13, unlock: ['oos08'] },
]
// @data-end TAPESTRY_OOS
