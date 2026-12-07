<template>
  <view class="wrap">
    <!-- 小红书容器里没有系统导航栏，自己放一个回主页的入口 -->
    <view class="home-link" @tap="goHome"><text>‹ 返回主页</text></view>

    <view class="head">
      <image class="head-icon" src="/static/icons/heart.svg" />
      <view class="head-body">
        <text class="title">答题记录</text>
        <text class="sub">只记每天第一次答题（能拿{{ BRAND.coin }}的那一轮）</text>
      </view>
    </view>

    <!-- 汇总 -->
    <view v-if="days.length" class="summary">
      <view class="sum-item"><text class="sum-num">{{ days.length }}</text><text class="sum-label">答题天数</text></view>
      <view class="sum-item"><text class="sum-num">{{ totalRupees }}</text><text class="sum-label">累计{{ BRAND.coin }}</text></view>
      <view class="sum-item"><text class="sum-num">{{ best }}</text><text class="sum-label">最佳成绩</text></view>
      <view class="sum-item"><text class="sum-num">{{ streak }}</text><text class="sum-label">连续天数</text></view>
    </view>

    <view v-if="!loaded" class="msg"><text>正在翻冒险手札…</text></view>
    <view v-else-if="!days.length" class="msg">
      <text>还没有记录</text>
      <text class="msg-sub">每天第一次答题后，成绩会记在这里</text>
    </view>

    <view v-else class="list">
      <view v-for="d in days" :key="d.date" class="day" :class="{ open: openDate === d.date }">
        <view class="day-row" @tap="toggle(d)">
          <view class="day-left">
            <text class="day-date">{{ dateLabel(d.date) }}</text>
            <text class="day-meta">{{ metaOf(d) }}</text>
          </view>
          <view class="day-score">
            <text class="score-num">{{ d.correct }}</text><text class="score-total">/{{ d.total }}</text>
          </view>
          <view class="day-rupee">
            <image class="rupee" :src="BRAND.coinIcon" />
            <text>+{{ d.earned }}</text>
          </view>
          <text v-if="d.detail" class="chev">{{ openDate === d.date ? '▾' : '▸' }}</text>
        </view>

        <!-- 逐题回看 -->
        <view v-if="openDate === d.date && d.detail" class="qs">
          <view v-for="(x, i) in d.qs" :key="x.id" class="q" :class="x.picked === x.right ? 'ok' : 'ng'">
            <view class="q-top">
              <text class="q-no">{{ i + 1 }}</text>
              <text class="q-game" :style="{ color: gameColor(x.game) }">{{ gameName(x.game) }}</text>
              <text class="q-mark">{{ x.picked === x.right ? '答对' : '答错' }}</text>
            </view>
            <text class="q-text">{{ x.q }}</text>
            <text class="q-ans">你的答案：{{ x.picked }}</text>
            <text v-if="x.picked !== x.right" class="q-right">正确答案：{{ x.right }}</text>
          </view>
          <text v-if="!d.done" class="q-note">这一轮中途离开了，只记到第 {{ d.qs.length }} 题</text>
        </view>
      </view>
      <text class="foot">{{ BRAND.historyFoot }}</text>
    </view>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { BRAND } from '../../brand/index.js'
import { onShow } from '@dcloudio/uni-app'
import { storeReady } from '../../utils/store.js'
import { todayKey } from '../../utils/quiz.js'
import { walletLedger, formatMs } from '../../utils/wallet.js'
import { listHistory } from '../../utils/history.js'
import { PERSONAS } from '../../utils/persona.js'
import { gameOf, gameLabel, SERIES } from '../../data/games.js'

const days = ref([])
const loaded = ref(false)
const openDate = ref('')

onShow(() => {
  storeReady().then(() => {
    const w = walletLedger()
    days.value = listHistory(w.days, w.times)
    loaded.value = true
  })
})

const totalRupees = computed(() => days.value.reduce((s, d) => s + d.earned, 0))
const best = computed(() => days.value.reduce((m, d) => Math.max(m, d.correct), 0) + '/10')
// 连续答题天数：从今天（今天还没答就从昨天）往前数
const streak = computed(() => {
  const set = {}
  days.value.forEach((d) => { set[d.date] = true })
  const cur = new Date()
  if (!set[todayKey(cur)]) cur.setDate(cur.getDate() - 1)
  let n = 0
  while (set[todayKey(cur)]) { n++; cur.setDate(cur.getDate() - 1) }
  return n
})

function dateLabel(date) {
  const t = new Date()
  if (date === todayKey(t)) return '今天'
  t.setDate(t.getDate() - 1)
  if (date === todayKey(t)) return '昨天'
  const [y, m, d] = date.split('-')
  return y === String(new Date().getFullYear()) ? `${+m}月${+d}日` : `${y}年${+m}月${+d}日`
}

function metaOf(d) {
  const parts = []
  const p = d.persona && PERSONAS[d.persona]
  if (p) parts.push(`「${p.title}」`)
  if (d.ms != null) parts.push(`用时 ${formatMs(d.ms)}`)
  else if (d.detail && !d.done) parts.push('中途离开')
  if (!d.detail) parts.push('无逐题详情')
  return parts.join(' · ')
}

function gameName(id) {
  if (id === SERIES) return '系列常识'
  return gameOf(id) ? gameLabel(id) : ''
}
function gameColor(id) {
  const g = gameOf(id)
  return g ? g.color : '#d9b45a'
}

function toggle(d) {
  if (!d.detail) return
  openDate.value = openDate.value === d.date ? '' : d.date
}

function goHome() {
  uni.reLaunch({ url: '/pages/index/index' })
}
</script>

<style scoped>
.wrap { padding: 32rpx 40rpx 60rpx; min-height: 100vh; box-sizing: border-box; }
.home-link { display: inline-block; padding: 8rpx 4rpx 20rpx; font-size: 26rpx; color: #d9b45a; }
.head { display: flex; align-items: center; margin-bottom: 28rpx; }
.head-icon { width: 72rpx; height: 72rpx; margin-right: 20rpx; }
.head-body { display: flex; flex-direction: column; }
.title { font-size: 44rpx; font-weight: 700; }
.sub { margin-top: 6rpx; font-size: 24rpx; color: #d9b45a; }
.summary { display: flex; padding: 24rpx 8rpx; border-radius: 28rpx; background: #183a2f; margin-bottom: 28rpx; }
.sum-item { flex: 1; display: flex; flex-direction: column; align-items: center; }
.sum-num { font-size: 36rpx; font-weight: 700; color: #f2c94c; }
.sum-label { margin-top: 4rpx; font-size: 22rpx; opacity: 0.65; }
.msg { display: flex; flex-direction: column; align-items: center; padding: 120rpx 0; font-size: 30rpx; opacity: 0.75; }
.msg-sub { margin-top: 12rpx; font-size: 24rpx; opacity: 0.7; }
.list { display: flex; flex-direction: column; }
.day { border-radius: 28rpx; background: #183a2f; overflow: hidden; }
.day + .day { margin-top: 16rpx; }
.day.open { border: 2rpx solid #d9b45a; }
.day-row { display: flex; align-items: center; padding: 24rpx 28rpx; }
.day-left { flex: 1; display: flex; flex-direction: column; min-width: 0; }
.day-date { font-size: 30rpx; font-weight: 700; }
.day-meta { margin-top: 6rpx; font-size: 22rpx; opacity: 0.65; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.day-score { margin: 0 20rpx; }
.score-num { font-size: 40rpx; font-weight: 700; color: #f2c94c; }
.score-total { font-size: 24rpx; opacity: 0.6; }
.day-rupee { display: flex; align-items: center; font-size: 26rpx; color: #7fe39a; min-width: 80rpx; }
.rupee { width: 30rpx; height: 30rpx; margin-right: 6rpx; }
.chev { margin-left: 12rpx; font-size: 24rpx; opacity: 0.6; }
.qs { padding: 0 20rpx 20rpx; }
.q { padding: 20rpx 22rpx; border-radius: 22rpx; background: #10261f; border-left: 6rpx solid #6fcf8f; }
.q.ng { border-left-color: #e0675a; }
.q + .q { margin-top: 12rpx; }
.q-top { display: flex; align-items: center; font-size: 22rpx; }
.q-no { width: 40rpx; height: 40rpx; line-height: 40rpx; text-align: center; border-radius: 50%; background: #183a2f; color: #d9b45a; margin-right: 12rpx; }
.q-game { flex: 1; font-weight: 700; }
.q-mark { color: #6fcf8f; }
.ng .q-mark { color: #e0675a; }
.q-text { display: block; margin-top: 10rpx; font-size: 28rpx; line-height: 1.5; }
.q-ans { display: block; margin-top: 8rpx; font-size: 24rpx; opacity: 0.8; }
.q-right { display: block; margin-top: 4rpx; font-size: 24rpx; color: #6fcf8f; }
.q-note { display: block; margin-top: 12rpx; font-size: 22rpx; opacity: 0.6; text-align: center; }
.foot { margin-top: 28rpx; text-align: center; font-size: 22rpx; opacity: 0.4; }
</style>
