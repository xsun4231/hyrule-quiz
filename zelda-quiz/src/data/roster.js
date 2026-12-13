// 成绩单角色池：在 12 个评价档位之外，再从全系列挑出的重要角色
//
// 判定流程：utils/persona.js 先按正确数、速度、选项风味算出“档位”（hero / zelda / ganon …），
// 再从这个档位的角色池里挑一位：基础角色（PERSONAS）+ 这里 tier 相同的角色。
// 本轮答到过哪些作品，就优先从这些作品的角色里挑；同一份成绩每次挑出的都是同一位。
//
// 字段：
//   id     与作品角色头像同名：src/static/chars/cast/<id>.png（见 src/data/cast.js）
//   tier   归入哪个评价档位，取 utils/persona.js 的 PERSONAS 键
//   game   出自哪部作品（games.js 的 id）
//   who / title / line / glyph / color   同 PERSONAS
//   from   角色特点出自题库的哪些题（questions.js 的 id）；写 'wiki' 的是题库里还没有、
//          参考 Zelda Wiki（docs/题库资料来源.md）写的
//
// 抖音版不放任天堂角色，这个文件只在小红书版里用到。
// id 定下后不要改：答题记录里存的是它。

// @data ROSTER —— 手改请保持一项一行
export const ROSTER = [
  // ---- hero：全对而且答得快 ----
  { id: 'link_loz', tier: 'hero', game: 'loz', who: '林克', title: '初代勇者', line: '9 座迷宫一路闯到死亡山，又快又准！', glyph: '剑', color: '#c9a227', from: ['loz08', 'loz13'] },
  { id: 'toon_link', tier: 'hero', game: 'ww', who: '林克', title: '风之勇者', line: '挥起风之杖指挥海风，49 座岛转眼答遍！', glyph: '杖', color: '#3a9ad9', from: ['ww02', 'ww08'] },
  { id: 'wolf_link', tier: 'hero', game: 'tp', who: '狼林克', title: '黄昏之狼', line: '在黄昏里也能一口叼住正确答案，又快又准！', glyph: '狼', color: '#5a5a7a', from: ['tp01', 'tp16'] },
  { id: 'sheik', tier: 'hero', game: 'oot', who: '希克', title: '神秘的希卡青年', line: '来无影去无踪，答完还顺手教你一段旋律。', glyph: '影', color: '#4a5a8a', from: ['oot03', 'c50'] },
  { id: 'four_links', tier: 'hero', game: 'fs', who: '四个林克', title: '四剑齐心', line: '一个人答出了四个人的速度，一题不错！', glyph: '四', color: '#c84b4b', from: ['fs01', 'fs09'] },

  // ---- zelda：全对，但想得比较久 ----
  { id: 'zelda_ss', tier: 'zelda', game: 'ss', who: '塞尔达', title: '女神的转世', line: '不慌不忙，每一题都像女神海利亚早有安排。', glyph: '神', color: '#6fa8dc', from: ['ss05', 'ss08'] },
  { id: 'zelda_botw', tier: 'zelda', game: 'botw', who: '塞尔达', title: '百年的守望', line: '独自撑了一百年，这点思考时间算什么？全对！', glyph: '守', color: '#4f74c8', from: ['botw14'] },
  { id: 'zelda_eow', tier: 'zelda', game: 'eow', who: '塞尔达', title: '智慧的再现', line: '想一想、再复制一个，第一次当主角就全部答对！', glyph: '复', color: '#3f8f6f', from: ['eow01', 'eow02'] },
  { id: 'nayru', tier: 'zelda', game: 'ooa', who: '奈尔', title: '时空的歌姬', line: '时光慢慢流淌，答案像歌声一样分毫不差。', glyph: '歌', color: '#4a8ab5', from: ['ooa01', 's05'] },
  { id: 'rauru', tier: 'zelda', game: 'totk', who: '劳鲁', title: '海拉鲁初代国王', line: '深思熟虑的开国之王，慢慢想，一题不错。', glyph: '王', color: '#3f9a8a', from: ['totk06', 'totk03'] },

  // ---- ganon：一半以上选了邪恶或离谱的选项 ----
  { id: 'ganon_loz', tier: 'ganon', game: 'loz', who: '加农', title: '野猪魔王', line: '长着獠牙盘踞死亡山，邪恶选项一个不落。', glyph: '猪', color: '#3a5ab0', from: ['loz06', 'loz08'] },
  { id: 'ghirahim', tier: 'ganon', game: 'ss', who: '基拉希姆', title: '魔族长', line: '舔了舔嘴唇，专挑最坏的那个选项。', glyph: '舔', color: '#8a3a5a', from: ['ss03'] },
  { id: 'vaati', tier: 'ganon', game: 'mc', who: '瓦提', title: '风之魔人', line: '剑术大赛轻松夺冠，转身就把正确答案变成了石像。', glyph: '瓦', color: '#6a4f9a', from: ['mc03', 'mc07', 'fs02'] },
  { id: 'agahnim', tier: 'ganon', game: 'alttp', who: '阿格尼姆', title: '篡位的魔法师', line: '开局像个英雄，转头就架空了国王，你的选项也是。', glyph: '法', color: '#a33a2f', from: ['alttp03', 'alttp10'] },
  { id: 'skull_kid', tier: 'ganon', game: 'mm', who: '骷髅小子', title: '戴假面的捣蛋鬼', line: '戴上姆吉拉的假面满天乱搞事，离谱选项全被你点了。', glyph: '骷', color: '#8a4fb8', from: ['mm02', 'c08'] },
  { id: 'dark_link', tier: 'ganon', game: 'aol', who: '黑暗林克', title: '最后的影子', line: '最后一战的对手是自己的影子，你被它带偏啦。', glyph: '黑', color: '#3a3a4a', from: ['aol02'] },
  { id: 'hilda', tier: 'ganon', game: 'albw', who: '希尔达', title: '洛拉尔的公主', line: '为了洛拉尔不惜背叛，坏选项也选得理直气壮。', glyph: '洛', color: '#6a3a7a', from: ['albw05', 'albw09'] },

  // ---- korok：一题都没答对 ----
  { id: 'navi', tier: 'korok', game: 'oot', who: '纳维', title: '嘿，听我说！', line: '一题都没对？德库树大人派我来叫醒你啦！', glyph: '听', color: '#4aa3d5', from: ['c34'] },
  { id: 'bunny_link', tier: 'korok', game: 'alttp', who: '兔子林克', title: '粉色的兔子', line: '没带月之珍珠就闯进暗之世界，只好先当一会儿兔子。', glyph: '兔', color: '#d0628c', from: ['alttp02'] },
  { id: 'tri', tier: 'korok', game: 'eow', who: '托力', title: '什么是“谢谢”', line: '“谢谢”是什么意思？“答对”又是什么意思？', glyph: '托', color: '#c9a227', from: ['eow08', 'c12'] },

  // ---- revali：答对 8 题以上而且很快 ----
  { id: 'urbosa', tier: 'revali', game: 'botw', who: '乌尔波扎', title: '雷霆英杰', line: '出手快如落雷，只差那么一点点就满分。', glyph: '雷', color: '#c0573a', from: ['botw13', 'wiki'] },
  { id: 'sidon', tier: 'revali', game: 'botw', who: '希多', title: '佐拉王子', line: '像逆流冲上瀑布一样快！我很看好你！', glyph: '鳍', color: '#c84b4b', from: ['wiki'] },
  { id: 'tulin', tier: 'revali', game: 'totk', who: '谭林', title: '风之贤者', line: '小小年纪就能乘风而起，答得又快又高！', glyph: '翔', color: '#4aa3b5', from: ['wiki'] },
  { id: 'riju', tier: 'revali', game: 'totk', who: '露珠', title: '雷之贤者', line: '格鲁德的年轻族长，一出手就是一道闪电。', glyph: '沙', color: '#d08a2e', from: ['wiki'] },

  // ---- purah：答对 8 题以上，想得比较久 ----
  { id: 'fi', tier: 'purah', game: 'ss', who: '法伊', title: '剑之精灵', line: '分析完毕：主人本轮正确率极高。建议：保持。', glyph: '析', color: '#6a8ac8', from: ['ss02', 'wiki'] },
  { id: 'aryll', tier: 'purah', game: 'ww', who: '亚莉尔', title: '望远镜少女', line: '端起望远镜一题题细看，答案几乎都没漏掉。', glyph: '望', color: '#3a7ab5', from: ['ww04', 'ww10'] },

  // ---- awake：开局迷糊，后半场明显变好 ----
  { id: 'link_la', tier: 'awake', game: 'la', who: '林克', title: '在海滩上醒来', line: '开局像刚从海难里醒来，越答越清醒，风之鱼都快被你叫醒了！', glyph: '梦', color: '#5aa0b8', from: ['la01', 'la04'] },
  { id: 'midna', tier: 'awake', game: 'tp', who: '米多娜', title: '黄昏的公主', line: '前半场还在捉弄人，后半场认真起来，原来是位公主！', glyph: '黄', color: '#3a4a5a', from: ['tp02', 'tp03'] },

  // ---- daruk：答对一半以上，答得飞快 ----
  { id: 'tetra', tier: 'daruk', game: 'ww', who: '泰特拉', title: '海盗头目', line: '开船从不看海图，凭直觉也闯对了一大半！', glyph: '盗', color: '#d06a3a', from: ['ww03', 'ww15'] },
  { id: 'din', tier: 'daruk', game: 'oos', who: '丁', title: '火焰舞者', line: '热情似火，边跳边点，居然大多都对！', glyph: '火', color: '#d04a3a', from: ['oos02', 's05'] },
  { id: 'ruto', tier: 'daruk', game: 'oot', who: '露托', title: '佐拉公主', line: '认定了就不改口，选答案也是一眼定下！', glyph: '佐', color: '#4a9ad0', from: ['oot07', 'c45'] },

  // ---- mipha：答对一半以上，稳稳当当 ----
  { id: 'saria', tier: 'mipha', game: 'oot', who: '萨莉亚', title: '森林的好朋友', line: '稳稳当当，像迷失森林里一直回响的那首歌。', glyph: '森', color: '#3f8f4f', from: ['oot01'] },
  { id: 'marin', tier: 'mipha', game: 'la', who: '玛琳', title: '爱唱歌的女孩', line: '不紧不慢地答题，歌声把挡路的海象都叫醒了。', glyph: '鸥', color: '#c84b4b', from: ['la04', 'la06', 'la11'] },
  { id: 'zelda_st', tier: 'mipha', game: 'st', who: '塞尔达', title: '灵魂搭档', line: '身体被夺走也不慌，附在盔甲上陪你稳稳答完。', glyph: '灵', color: '#d0628c', from: ['st03', 'st04'] },
  { id: 'totem_links', tier: 'mipha', game: 'tfh', who: '图腾林克', title: '叠叠图腾', line: '一个站在一个肩上，三人共用一条命，稳扎稳打！', glyph: '叠', color: '#3f8f4f', from: ['tfh02', 'tfh10'] },

  // ---- bokoblin：答得飞快但大多答错 ----
  { id: 'linebeck', tier: 'bokoblin', game: 'ph', who: '林贝克船长', title: '贪财的船长', line: '一听有宝藏就冲，选项还没看完手就点下去了！', glyph: '船', color: '#a33a2f', from: ['ph04', 'ph11'] },

  // ---- beedle：其他情况 ----
  { id: 'ravio', tier: 'beedle', game: 'albw', who: '拉维奥', title: '租借商人', line: '答案暂时缺货，要不先租几个回去？', glyph: '租', color: '#8a4fb8', from: ['albw03', 'albw07'] },
]
// @data-end ROSTER
