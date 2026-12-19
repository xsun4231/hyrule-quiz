// 各平台不同的名称、用词和图标。小红书 / 小程序用默认版；抖音「互动空间」版（H5-DOUYIN）用 douyin.js。
// #ifdef H5-DOUYIN
export { BRAND } from './douyin.js'
// #endif
// #ifndef H5-DOUYIN
export const BRAND = {
  name: '海拉鲁知识检定',
  short: '海拉鲁检定',
  coin: '卢比',
  coinIcon: '/static/icons/rupee.svg',
  guideIcon: '/static/icons/fairy.svg',
  guideCall: 'Hey! Listen!', // 点击妖精时的气泡文字
  sub: '答完生成今日成绩单',
  disclaimer: '粉丝自制知识问答，与任天堂官方无关',
  cardDisclaimer: '粉丝自制问答 · 与任天堂官方无关',
  cardFooter: '来挑战今天的 10 问，看看你是哪位角色',
  okLines: ['叮！回答正确～', '漂亮！获得 1 卢比', '纳维说：Excellent!', '大师之剑闪了一下光！'],
  ngLines: ['哎呀，答错啦', '克洛格在旁边偷笑…', '差一点点就对了', '再接再厉，勇者！'],
  evilLines: ['这…这是加农的选项吧？', '你身上有魔王的气息……'],
  sillyLines: ['呀哈哈！这个选项太离谱了', '海拉鲁的居民都惊呆了'],
  historyFoot: '逐题详情保存在这台手机上，最多保留最近 60 天；卢比数会随存档同步',
}
// #endif
