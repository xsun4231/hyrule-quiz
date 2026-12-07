// 「今天」是哪一天：北京时间 0 点换日，和小红书榜单的换期时间一致。
// 题目、卢比、答题记录和排行榜都按它算。
export function todayKey(d = new Date()) {
  // #ifdef H5-DOUYIN
  // 抖音版没有排行榜，按手机本地时间换日
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
  // #endif
  // #ifndef H5-DOUYIN
  return new Date(d.getTime() + 8 * 3600 * 1000).toISOString().slice(0, 10)
  // #endif
}

// 这一天所在那周的周一
export function mondayOf(date) {
  const d = new Date(date + 'T00:00:00Z')
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7))
  return d.toISOString().slice(0, 10)
}
