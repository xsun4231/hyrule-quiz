<template>
  <view class="wrap">
    <view class="home-link" @tap="goHome"><text>‹ 返回主页</text></view>

    <view class="head">
      <image class="head-icon" src="/static/icons/book.svg" />
      <view class="head-body">
        <text class="title">海拉鲁知识库</text>
        <text class="sub">答对题目，点亮历代作品的挂毯</text>
      </view>
    </view>

    <view class="purse">
      <view class="purse-row">
        <text class="purse-label">已点亮</text>
        <text class="purse-note">挂毯已开放 {{ openCount }} / {{ rows.length }} 部</text>
      </view>
      <view class="purse-row start">
        <text class="purse-num">{{ litTotal }}</text>
        <text class="purse-of">/ {{ itemTotal }} 块</text>
      </view>
      <view class="bar"><view class="bar-fill" :style="{ width: pct(litTotal, itemTotal) }" /></view>
    </view>

    <text class="sec">作品年表</text>
    <view v-for="r in rows" :key="r.id" class="row">
      <view class="year-col">
        <text class="year">{{ r.year }}</text>
        <view class="line" />
      </view>
      <view class="card" :class="{ soon: !r.t }" @tap="open(r)">
        <view v-if="r.cover" class="thumb">
          <image class="thumb-img" :src="r.cover" mode="aspectFill" lazy-load />
        </view>
        <view v-else class="thumb plain" :style="{ background: r.color }"><text>{{ r.zh.slice(0, 1) }}</text></view>
        <view class="card-body">
          <text class="card-name">《{{ r.zh }}》</text>
          <text class="card-meta">{{ r.year }} 年发售 · {{ r.platform }}</text>
          <text v-if="r.story" class="card-story">{{ r.story }}</text>
          <text v-if="r.score" class="card-stat">{{ r.score }}</text>
          <text v-if="r.sales" class="card-stat">{{ r.sales }}</text>
          <view v-if="r.t" class="prog">
            <view class="bar small"><view class="bar-fill" :style="{ width: pct(r.lit, r.total) }" /></view>
            <text class="prog-num">{{ r.lit }} / {{ r.total }}</text>
          </view>
          <text v-else class="soon-tag">挂毯制作中</text>
        </view>
      </view>
    </view>

    <text class="foot">每块挂毯关联几道题，答对其中任意一道就会点亮。练习轮答对的也算。</text>
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { GAMES } from '../../data/games.js'
import { tapestryOf } from '../../data/tapestry/index.js'
import { COVERS } from '../../data/assets.js'
import { coverSrc } from '../../data/prizes.js'
import { infoOf, scoreText, salesText } from '../../data/gameinfo.js'
import { litCount } from '../../utils/known.js'
import { storeReady } from '../../utils/store.js'

const rows = ref([])
const litTotal = ref(0)
const itemTotal = ref(0)
const openCount = ref(0)

// 年表缩略图用作品封面（兑换所里的那批）。同一部有好几张时优先用 <id>_poster（海报/包装图），
// 两部共用一张的（不可思议的果实）按 also 找
function coverOf(id) {
  if (COVERS[`${id}_poster`]) return coverSrc(`${id}_poster`)
  if (COVERS[id]) return coverSrc(id)
  const k = Object.keys(COVERS).find((key) => COVERS[key].game === id || (COVERS[key].also || []).includes(id))
  return k ? coverSrc(k) : ''
}

function refresh() {
  let lit = 0
  let all = 0
  let open = 0
  rows.value = GAMES.map((g) => {
    const t = tapestryOf(g.id)
    const info = infoOf(g.id)
    const r = {
      id: g.id, zh: g.zh, year: g.year, platform: g.platform, color: g.color, t, lit: 0, total: 0,
      cover: coverOf(g.id), story: info ? info.story : '', score: scoreText(info), sales: salesText(info),
    }
    if (t) {
      r.lit = litCount(t.items)
      r.total = t.items.length
      lit += r.lit
      all += r.total
      open++
    }
    return r
  })
  litTotal.value = lit
  itemTotal.value = all
  openCount.value = open
}

// 从挂毯页答完题回来时数字要更新
onShow(() => { storeReady().then(refresh) })

function pct(a, b) {
  return b ? `${Math.round((a / b) * 100)}%` : '0%'
}

function open(r) {
  if (!r.t) {
    uni.showToast({ title: '这部作品的挂毯还在制作中', icon: 'none' })
    return
  }
  uni.navigateTo({ url: `/pages/kb/tapestry?game=${r.id}` })
}

function goHome() {
  uni.reLaunch({ url: '/pages/index/index' })
}
</script>

<style scoped>
.wrap { padding: 32rpx 40rpx 80rpx; min-height: 100vh; box-sizing: border-box; display: flex; flex-direction: column; }
.home-link { align-self: flex-start; display: inline-block; padding: 8rpx 4rpx 20rpx; font-size: 26rpx; color: #d9b45a; }
.head { display: flex; align-items: center; margin-bottom: 24rpx; }
.head-icon { width: 72rpx; height: 72rpx; margin-right: 20rpx; }
.head-body { display: flex; flex-direction: column; }
.title { font-size: 44rpx; font-weight: 700; }
.sub { margin-top: 6rpx; font-size: 24rpx; color: #d9b45a; }

.purse { padding: 24rpx 32rpx; border-radius: 28rpx; background: #1f4a3b; border: 2rpx solid #d9b45a; }
.purse-row { display: flex; align-items: baseline; justify-content: space-between; }
.purse-row.start { justify-content: flex-start; margin: 8rpx 0 16rpx; }
.purse-label { font-size: 26rpx; opacity: 0.8; }
.purse-note { font-size: 22rpx; color: #d9b45a; }
.purse-num { font-size: 56rpx; font-weight: 700; color: #f2d27a; margin-right: 10rpx; }
.purse-of { font-size: 26rpx; opacity: 0.8; }
.bar { height: 14rpx; border-radius: 8rpx; background: #10261f; overflow: hidden; }
.bar.small { flex: 1; height: 10rpx; }
.bar-fill { height: 100%; border-radius: 8rpx; background: #d9b45a; }

.sec { margin: 44rpx 0 20rpx; font-size: 32rpx; font-weight: 700; }
.row { display: flex; }
.year-col { width: 80rpx; flex-shrink: 0; display: flex; flex-direction: column; align-items: center; }
.year { margin-top: 20rpx; font-size: 22rpx; font-weight: 700; color: #f2d27a; }
.line { flex: 1; width: 4rpx; margin-top: 10rpx; background: #24493c; }
.card { flex: 1; min-width: 0; display: flex; margin: 0 0 20rpx 20rpx; padding: 18rpx; border-radius: 24rpx; background: #183a2f; border: 2rpx solid #24493c; }
.card.soon { background: #132e25; border-style: dashed; border-color: #2c5547; }
.thumb { width: 104rpx; height: 156rpx; flex-shrink: 0; border-radius: 12rpx; overflow: hidden; border: 2rpx solid #d9b45a; }
.thumb-img { width: 100%; height: 100%; }
.thumb.plain { border: none; display: flex; align-items: center; justify-content: center; font-size: 44rpx; font-weight: 700; opacity: 0.55; }
.card-body { flex: 1; min-width: 0; margin-left: 22rpx; display: flex; flex-direction: column; }
.card-name { font-size: 30rpx; font-weight: 700; }
.card-meta { margin-top: 6rpx; font-size: 22rpx; color: #d9b45a; }
.card-story { margin-top: 10rpx; font-size: 24rpx; line-height: 1.6; color: #dfeae5; }
.card-stat { margin-top: 6rpx; font-size: 22rpx; color: #9fb8ad; }
.prog { margin-top: 14rpx; display: flex; align-items: center; }
.prog-num { margin-left: 14rpx; font-size: 22rpx; color: #d9b45a; }
.soon-tag { margin-top: 14rpx; font-size: 22rpx; color: #9fb8ad; }
.soon .card-name { opacity: 0.7; }
.foot { margin-top: 24rpx; font-size: 22rpx; opacity: 0.5; text-align: center; }
</style>
