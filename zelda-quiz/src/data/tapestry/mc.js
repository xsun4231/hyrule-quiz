// 《缩小帽》挂毯
//   完整图 src/static/tapestry/mc.webp：用 Gemini 按系列统一风格出的整张挂毯（Issue #19 评论里的提示词），
//     原图 Gemini_Generated_Image_yiv527…jpeg，裁 (45,73)–(626,1467) 去掉画轴和墙，得到 581×1394
//   底图 src/static/tapestry/mc_base.webp：从完整图生成的“没绣完”的挂毯，每块图案的位置只剩底布和一圈淡淡的刺绣底稿
//     生成脚本 art/tapestry/make_blank_base.py（读这个文件里的坐标），改了坐标要重新跑一遍
//
// 字段同 oot.js：id / title / fact / x y w h（百分比）/ unlock（题目 id，空 = 还没有对应的题）/ start（开局就点亮）

// @data TAPESTRY_MC —— 手改请保持一项一行
export const ITEMS = [
  { id: 'gate', title: '小人族的门', fact: '传说小人族（皮克利）和人类世界之间的门每一百年才打开一次，所以海拉鲁每年都办皮克利节纪念他们。', x: 28, y: 6.5, w: 44, h: 20.5, unlock: ['mc05'], start: true },
  { id: 'grandpa', title: '爷爷托付的剑', fact: '林克的爷爷史密斯是个铁匠，开场让林克把要颁给剑术大赛冠军的剑送去。', x: 8, y: 12.5, w: 24, h: 13.5, unlock: ['mc06'], start: true },
  { id: 'vaati1', title: '剑术大赛冠军瓦提', fact: '瓦提在皮克利节上以剑术大赛冠军身份亮相，随后打碎圣剑，放出了被封印的魔物。把塞尔达变成石像的，也是他。', x: 67, y: 12.5, w: 25, h: 14, unlock: ['mc07', 'mc03'] },
  { id: 'ezlo', title: '会说话的帽子', fact: '戴在林克头上、会说话的帽子叫埃泽罗。戴上它，林克可以变得和小人族一样小。', x: 8, y: 34, w: 26, h: 13.5, unlock: ['mc01', 'mc02'] },
  { id: 'statue', title: '石化的塞尔达', fact: '瓦提一直在寻找的「光之力量」，最后发现藏在塞尔达公主的身体里。', x: 37, y: 30, w: 26, h: 18, unlock: ['mc08'] },
  { id: 'kinstone', title: '徽章碎片', fact: '林克和村民把各自手里的半块徽章碎片拼在一起，地图上就会冒出新的宝箱、道路或心之碎片。', x: 66, y: 36, w: 26, h: 10.5, unlock: ['mc12'] },
  { id: 'sage', title: '埃泽罗的真实身份', fact: '帽子埃泽罗，原本是被瓦提变成帽子的小人族贤者。', x: 11, y: 60, w: 19, h: 9, unlock: ['mc04'] },
  { id: 'elements', title: '四种元素', fact: '集齐大地、火、水、风四种元素，就能把破碎的皮克利之剑重铸成能把人一分为四的四支剑。', x: 32, y: 59.5, w: 33, h: 15, unlock: ['mc09'] },
  { id: 'cap', title: '魔法帽的愿望', fact: '打倒瓦提后，塞尔达公主戴上魔法帽许愿，让海拉鲁恢复了原状。', x: 69, y: 63, w: 23, h: 10, unlock: ['mc10'] },
  { id: 'vaati', title: '魔人瓦提', fact: '瓦提吸走光之力量化身魔人，林克用四支剑在海拉鲁城打倒了他。', x: 9, y: 77, w: 84, h: 16, unlock: ['mc13'] },
]
// @data-end TAPESTRY_MC
