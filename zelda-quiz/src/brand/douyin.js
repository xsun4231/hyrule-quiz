// 抖音「互动空间」版的名称、用词、角色评价。角色和画面全部原创；名称由作者选定，含「海拉鲁」。
// 题目本身仍是《塞尔达传说》系列冷知识，所以免责声明里照实写明。
import { ART, avatar } from './douyin-art.js'

export const BRAND = {
  name: '海拉鲁每日测验',
  short: '海拉鲁每日测验',
  coin: '星币',
  coinIcon: ART.coin,
  guideIcon: ART.lantern,
  guideCall: '叮铃～',
  emblem: ART.compass,
  sub: '答完生成今日成绩单',
  disclaimer: '粉丝自制问答，题目涉及《塞尔达传说》系列，与任天堂官方无关',
  cardDisclaimer: '粉丝自制问答 · 与任天堂官方无关',
  cardFooter: '今天的 10 问，你会是哪位旅人',
  okLines: ['叮！回答正确～', '漂亮！获得 1 星币', '小灯笼亮了一下！', '这题难不倒你！'],
  ngLines: ['哎呀，答错啦', '小灯笼暗了一下…', '差一点点就对了', '再接再厉，旅人！'],
  evilLines: ['这…这个选项有点坏坏的', '你身上有反派的气息……'],
  sillyLines: ['哈哈，这个选项太离谱了', '路过的旅人都惊呆了'],
  historyFoot: '记录只保存在这台手机上，逐题详情最多保留最近 60 天；清除缓存后会丢失',
}

// id 与 utils/persona.js 的判定规则一致
export const PERSONAS = {
  hero: { who: '金鬃狮', title: '无双勇者', line: '又快又准，整片旷野都在为你喝彩！', glyph: '勇', color: '#3f8f4f' },
  zelda: { who: '银羽鸮', title: '智慧贤者', line: '每一题都深思熟虑，答案早在你心中。', glyph: '智', color: '#4f74c8' },
  ganon: { who: '黑角羊', title: '反派本派', line: '离谱又邪恶的选项全被你选中，你是故意的吧？', glyph: '魔', color: '#7a2f3f' },
  korok: { who: '迷糊熊猫', title: '佛系路人', line: '一题都没答对……送你一颗种子，明天再来！', glyph: '佛', color: '#c9a227' },
  revali: { who: '追风隼', title: '疾风旅者', line: '快得像一阵风，就差那么一点点完美。', glyph: '风', color: '#4aa3b5' },
  purah: { who: '眼镜狐', title: '考据学家', line: '严谨推理，资料都被你翻完了。', glyph: '考', color: '#d0628c' },
  awake: { who: '睡醒猫', title: '渐入佳境', line: '开局迷糊，越答越清醒，状态正在回来！', glyph: '醒', color: '#5a9a7a' },
  daruk: { who: '莽撞熊', title: '直觉选手', line: '想都不想直接冲，居然大多都撞对了！', glyph: '撞', color: '#b0623a' },
  mipha: { who: '温柔鹿', title: '可靠伙伴', line: '稳稳当当，是让人安心的冒险伙伴。', glyph: '稳', color: '#c84b4b' },
  bokoblin: { who: '冲锋猪', title: '冲就完事了', line: '选项还没看完手就点下去了，嘿呀！', glyph: '嘿', color: '#c0573a' },
  paya: { who: '害羞兔', title: '慢热思考者', line: '想了好久好久……下次一定能答对的！', glyph: '羞', color: '#8a6fb8' },
  beedle: { who: '赶路獾', title: '见习旅人', line: '知识暂时缺货，明天再出发～', glyph: '旅', color: '#d08a2e' },
}

export const personaImage = avatar
