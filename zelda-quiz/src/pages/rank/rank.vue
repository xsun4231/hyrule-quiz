<template>
  <view class="wrap">
    <!-- 小红书容器里没有系统导航栏，自己放一个回主页的入口 -->
    <view class="home-link" @tap="goHome"><text>‹ 返回主页</text></view>

    <!-- 榜单切换：卢比榜 / 速度榜 -->
    <view class="tabs">
      <view v-for="k in KINDS" :key="k" class="tab" :class="{ on: kind === k }" @tap="switchKind(k)">
        <text>{{ BOARDS[k].name }}</text>
      </view>
    </view>

    <view class="head">
      <image class="head-icon" :src="kind === 'speed' ? '/static/icons/fairy.svg' : '/static/icons/rupee.svg'" />
      <view class="head-body">
        <text class="title">{{ kind === 'speed' ? '答题速度榜' : '卢比排行榜' }}</text>
        <text class="sub">{{ subText }}</text>
      </view>
    </view>

    <!-- 按周期看；今日榜大家答的是同一套题，最公平 -->
    <view v-if="periods.length > 1" class="periods">
      <view v-for="p in periods" :key="p" class="period" :class="{ on: period === p }" @tap="switchPeriod(p)">
        <text>{{ PERIOD_NAMES[p] }}</text>
      </view>
      <text class="reset">{{ resetText }}</text>
    </view>

    <view v-if="state === 'loading'" class="msg"><text>正在向海拉鲁城打听名次…</text></view>
    <view v-else-if="state === 'denied'" class="msg"><text>排行榜暂时没有开放</text></view>
    <view v-else-if="state === 'error'" class="msg">
      <text>排行榜没加载出来</text>
      <button class="btn-ghost retry" @tap="load(true)">再试一次</button>
    </view>
    <template v-else>
      <view v-if="!list.length" class="msg"><text>{{ kind === 'speed' ? '还没有人上榜，来当第一个快枪手！' : '还没有人上榜，快去答题赚卢比！' }}</text></view>
      <view v-else class="list">
        <view v-for="row in list" :key="row.rank" class="row" :class="'top' + Math.min(row.rank, 4)">
          <text class="rank">{{ row.rank }}</text>
          <text class="name">{{ row.nickname || '神秘的勇者' }}</text>
          <text v-if="row.sec != null" class="row-time">{{ formatMs(row.sec * 1000) }}</text>
          <image v-if="kind === 'rupee'" class="row-rupee" src="/static/icons/rupee.svg" />
          <text class="score">{{ scoreText(kind, row.score) }}</text>
        </view>
      </view>
    </template>

    <!-- 本人名次固定在底部 -->
    <view v-if="state === 'ok'" class="mine">
      <text class="mine-label">我的名次</text>
      <text class="mine-rank">{{ mineText }}</text>
      <text class="mine-extra">{{ mineExtra }}</text>
    </view>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { onLoad, onPullDownRefresh } from '@dcloudio/uni-app'
import { loadBoard, BOARDS, PERIOD_NAMES, SPEED_MIN_CORRECT, scoreText } from '../../utils/leaderboard.js'
import { wallet, weekRupees, formatMs, refreshWallet } from '../../utils/wallet.js'

const RUPEE_SUB = {
  day: '当天第一次答完 10 题的卢比 · 同分比用时',
  week: '周一到今天累计的卢比',
  all: '按累计卢比排名 · 前 100 名',
}
const KINDS = Object.keys(BOARDS)
const kind = ref('rupee')
const period = ref(BOARDS.rupee.periods[0])
const state = ref('loading')
const list = ref([])
const mine = ref(null)
let seq = 0

const periods = computed(() => BOARDS[kind.value].periods)
const subText = computed(() => kind.value === 'speed'
  ? `平均每题用时 · 每天第一次答题且答对 ${SPEED_MIN_CORRECT} 题以上`
  : RUPEE_SUB[period.value])
const resetText = computed(() => {
  if (period.value === 'day') return '每天 00:00 更新'
  return period.value === 'week' ? '每周一 00:00 更新' : ''
})
const mineText = computed(() => {
  const m = mine.value
  if (!m) return '—'
  if (m.status === 'EXACT') return `第 ${m.rank} 名`
  if (m.status === 'OVER_LIMIT') return '500 名以外'
  return '还没上榜'
})
const mineExtra = computed(() => {
  const m = mine.value
  if (kind.value === 'rupee') {
    if (period.value === 'all') return `累计获得 ${wallet.total} 卢比`
    if (period.value === 'week') return `本周共 ${weekRupees()} 卢比`
    if (m && m.status === 'EXACT') return `今日 ${m.score} 卢比 · ${formatMs(m.sec * 1000)}`
    return wallet.today === null ? '今天还没答题' : `今日 ${wallet.today} 卢比`
  }
  return m && m.status === 'EXACT' ? `最快 ${scoreText('speed', m.score)}` : ''
})

async function load(force = false) {
  const my = ++seq // 切换太快时只认最后一次请求
  state.value = 'loading'
  refreshWallet() // 可能刚过换日时间
  const res = await loadBoard(kind.value, period.value, force)
  if (my !== seq) return
  if (res.state === 'ok') {
    list.value = res.list
    mine.value = res.mine
  }
  state.value = res.state
}

// 回主页：清掉页面栈，避免从成绩单进来再返回时又落回成绩单
function goHome() {
  uni.reLaunch({ url: '/pages/index/index' })
}

function switchKind(k) {
  if (k === kind.value) return
  kind.value = k
  period.value = BOARDS[k].periods[0]
  load()
}

function switchPeriod(p) {
  if (p === period.value) return
  period.value = p
  load()
}

onLoad((opts) => {
  if (opts && BOARDS[opts.board]) {
    kind.value = opts.board
    period.value = BOARDS[opts.board].periods[0]
  }
  load()
})
onPullDownRefresh(() => load(true).then(() => uni.stopPullDownRefresh()))
</script>

<style scoped>
.wrap { padding: 32rpx 40rpx 200rpx; min-height: 100vh; box-sizing: border-box; }
.home-link { align-self: flex-start; display: inline-block; padding: 8rpx 4rpx 20rpx; font-size: 26rpx; color: #d9b45a; }
.tabs { display: flex; padding: 6rpx; border-radius: 40rpx; background: #183a2f; margin-bottom: 32rpx; }
.tab { flex: 1; text-align: center; padding: 16rpx 0; border-radius: 34rpx; font-size: 28rpx; opacity: 0.7; }
.tab.on { background: #d9b45a; color: #10261f; font-weight: 700; opacity: 1; }
.head { display: flex; align-items: center; margin-bottom: 24rpx; }
.head-icon { width: 72rpx; height: 72rpx; margin-right: 20rpx; }
.head-body { display: flex; flex-direction: column; }
.title { font-size: 44rpx; font-weight: 700; }
.sub { margin-top: 6rpx; font-size: 24rpx; color: #d9b45a; }
.periods { display: flex; margin-bottom: 24rpx; }
.period { padding: 8rpx 28rpx; margin-right: 16rpx; border-radius: 30rpx; border: 2rpx solid #24493c; font-size: 24rpx; opacity: 0.75; }
.period.on { border-color: #d9b45a; color: #d9b45a; opacity: 1; }
.reset { margin-left: auto; align-self: center; font-size: 22rpx; opacity: 0.6; }
.msg { display: flex; flex-direction: column; align-items: center; padding: 120rpx 0; font-size: 28rpx; opacity: 0.7; }
.retry { margin-top: 32rpx; padding: 0 48rpx; }
.list { display: flex; flex-direction: column; }
.row { display: flex; align-items: center; padding: 22rpx 28rpx; border-radius: 28rpx; background: #183a2f; }
.row + .row { margin-top: 14rpx; }
.rank { width: 64rpx; font-size: 30rpx; font-weight: 700; color: #9fb8ad; }
.name { flex: 1; font-size: 28rpx; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; margin-right: 16rpx; }
.row-rupee { width: 32rpx; height: 32rpx; margin-right: 8rpx; }
.row-time { margin-right: 20rpx; font-size: 24rpx; opacity: 0.7; }
.score { min-width: 60rpx; text-align: right; font-size: 30rpx; font-weight: 700; }
.top1 { background: #4a3c17; border: 2rpx solid #d9b45a; }
.top1 .rank { color: #f2c94c; }
.top2 { background: #2f3a38; border: 2rpx solid #b9c4c0; }
.top2 .rank { color: #dfe6e3; }
.top3 { background: #3e2d22; border: 2rpx solid #c08a5a; }
.top3 .rank { color: #e0a878; }
.mine { position: fixed; left: 24rpx; right: 24rpx; bottom: 24rpx; display: flex; align-items: center; padding: 28rpx 32rpx; border-radius: 32rpx; background: #1f4a3b; border: 2rpx solid #d9b45a; box-shadow: 0 8rpx 24rpx rgba(0, 0, 0, 0.35); }
.mine-label { font-size: 24rpx; opacity: 0.7; margin-right: 16rpx; }
.mine-rank { flex: 1; font-size: 32rpx; font-weight: 700; color: #f2c94c; }
.mine-extra { font-size: 24rpx; opacity: 0.8; }
</style>
