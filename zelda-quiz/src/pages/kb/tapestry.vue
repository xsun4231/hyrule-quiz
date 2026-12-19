<template>
  <view class="wrap" v-if="t">
    <view class="back-link" @tap="back"><text>‹ 知识库</text></view>

    <view class="head">
      <text class="title">《{{ game.zh }}》</text>
      <text class="count">已点亮 {{ lit }} / {{ t.items.length }}</text>
    </view>
    <text class="tip">答对一道相关的题，挂毯就补上一块。点已经补上的图块可以放大看</text>

    <!-- 底图是游戏开局时的空白挂毯；每一块按顺序盖上去：点亮的取完整图，没点亮的取底图（免得被旁边点亮的块盖住） -->
    <view class="tapestry" :style="{ paddingTop: ratio }">
      <image class="tp-img" :src="t.base" mode="scaleToFill" />
      <view
        v-for="it in cells"
        :key="it.id"
        class="cell"
        :class="{ focus: focusId === it.id }"
        :style="it.cellStyle"
        @tap="openItem(it)"
      >
        <image class="cell-img" :src="it.lit ? t.src : t.base" mode="scaleToFill" :style="it.imgStyle" />
        <text v-if="!it.lit" class="q-mark">?</text>
        <view v-if="focusId === it.id" class="ring" />
      </view>
    </view>

    <view class="cta" @tap="play"><text>挑战《{{ game.zh }}》10 题</text></view>
    <text class="cta-note">只出本作的题，还没答对过的优先</text>

    <!-- 知识卡 -->
    <view v-if="card" class="mask" @tap="card = null">
      <view class="sheet" @tap.stop>
        <view v-if="card.lit" class="crop" :style="card.boxStyle">
          <image class="crop-img" :src="t.src" mode="scaleToFill" :style="card.imgStyle" />
        </view>
        <text class="card-title">{{ card.lit ? card.title : '？？？' }}</text>
        <text v-if="card.lit" class="card-fact">{{ card.fact }}</text>
        <text v-else-if="!card.qs.length" class="card-fact dim">这一块的题目还在准备中，敬请期待。</text>
        <view v-else class="card-lock">
          <text class="lock-lead">答对下面任意一道题就能点亮：</text>
          <text v-for="q in card.qs" :key="q.id" class="lock-q">· {{ q.q }}</text>
        </view>
        <view class="sheet-btns">
          <view v-if="!card.lit && card.qs.length" class="btn gold" @tap="play"><text>去答题</text></view>
          <view class="btn" @tap="card = null"><text>{{ card.lit ? '好的' : '以后再说' }}</text></view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { gameOf } from '../../data/games.js'
import { QUESTIONS } from '../../data/questions.js'
import { tapestryOf } from '../../data/tapestry/index.js'
import { isLit } from '../../utils/known.js'
import { storeReady } from '../../utils/store.js'

const t = ref(null)
const game = ref(null)
const items = ref([])
const focusId = ref('')
const card = ref(null)

// 开局就有的几块已经画在底图上，不用再盖一层
const cells = computed(() => items.value.filter((it) => !it.start))
const lit = computed(() => items.value.filter((it) => it.lit).length)
const ratio = computed(() => (t.value ? `${(t.value.h / t.value.w) * 100}%` : '0'))

const Q_BY_ID = {}
QUESTIONS.forEach((q) => { Q_BY_ID[q.id] = q })

onLoad((opts) => {
  t.value = tapestryOf(opts.game)
  game.value = gameOf(opts.game)
  focusId.value = opts.focus || ''
})

onShow(() => {
  if (!t.value) return
  storeReady().then(() => {
    items.value = t.value.items.map((it) => Object.assign({}, it, {
      lit: isLit(it),
      cellStyle: { left: `${it.x}%`, top: `${it.y}%`, width: `${it.w}%`, height: `${it.h}%` },
      // 格子里放一张和整幅挂毯一样大的图，再挪到对应位置，只露出这一块
      imgStyle: { width: `${10000 / it.w}%`, height: `${10000 / it.h}%`, left: `${(-it.x * 100) / it.w}%`, top: `${(-it.y * 100) / it.h}%` },
    }))
    // 从答题反馈点“查看”进来：直接打开刚点亮的那一块
    if (focusId.value && !card.value) {
      const it = items.value.find((x) => x.id === focusId.value)
      if (it) openItem(it)
    }
  })
})

// 知识卡顶部的放大图：把挂毯原图放大，只露出这一块（单位 rpx）
function cropStyles(it) {
  const W = t.value.w
  const H = t.value.h
  const aspect = (it.h * H) / (it.w * W)
  const maxW = 560
  const maxH = 520
  let bw = maxW
  let bh = maxW * aspect
  if (bh > maxH) { bh = maxH; bw = maxH / aspect }
  const iw = (bw * 100) / it.w
  const ih = (iw * H) / W
  return {
    boxStyle: { width: `${bw}rpx`, height: `${bh}rpx` },
    imgStyle: { width: `${iw}rpx`, height: `${ih}rpx`, left: `${(-it.x * iw) / 100}rpx`, top: `${(-it.y * ih) / 100}rpx` },
  }
}

function openItem(it) {
  const qs = it.unlock.map((id) => Q_BY_ID[id]).filter(Boolean)
  card.value = Object.assign({}, it, { qs }, it.lit ? cropStyles(it) : {})
}

function play() {
  card.value = null
  uni.navigateTo({ url: `/pages/quiz/quiz?mode=game:${t.value.game}` })
}

function back() {
  const pages = getCurrentPages()
  if (pages.length > 1) uni.navigateBack()
  else uni.reLaunch({ url: '/pages/kb/kb' })
}
</script>

<style scoped>
.wrap { padding: 32rpx 32rpx 80rpx; min-height: 100vh; box-sizing: border-box; display: flex; flex-direction: column; }
.back-link { align-self: flex-start; padding: 8rpx 4rpx 16rpx; font-size: 26rpx; color: #d9b45a; }
.head { display: flex; align-items: baseline; justify-content: space-between; }
.title { font-size: 44rpx; font-weight: 700; }
.count { font-size: 26rpx; color: #d9b45a; }
.tip { margin: 8rpx 0 24rpx; font-size: 22rpx; opacity: 0.6; }

.tapestry { position: relative; width: 100%; height: 0; border-radius: 12rpx; overflow: hidden; box-shadow: 0 8rpx 40rpx rgba(0, 0, 0, 0.5); }
.tp-img { position: absolute; left: 0; top: 0; width: 100%; height: 100%; }
.cell { position: absolute; overflow: hidden; display: flex; align-items: center; justify-content: center; }
.cell-img { position: absolute; max-width: none; }
.q-mark { position: relative; font-size: 32rpx; font-weight: 700; color: rgba(242, 210, 122, 0.55); }
.cell.focus { z-index: 1; }
.ring { position: absolute; left: 0; top: 0; right: 0; bottom: 0; box-sizing: border-box; border-radius: 10rpx; border: 4rpx solid #f2d27a; box-shadow: 0 0 24rpx rgba(242, 210, 122, 0.9); animation: pulse 1.4s ease-in-out 3; }
@keyframes pulse { 0%, 100% { box-shadow: 0 0 8rpx rgba(242, 210, 122, 0.5); } 50% { box-shadow: 0 0 36rpx rgba(242, 210, 122, 1); } }

.cta { margin-top: 36rpx; height: 92rpx; border-radius: 46rpx; background: #d9b45a; color: #10261f; font-size: 30rpx; font-weight: 700; display: flex; align-items: center; justify-content: center; }
.cta-note { margin-top: 12rpx; font-size: 22rpx; opacity: 0.55; text-align: center; }

.mask { position: fixed; left: 0; top: 0; right: 0; bottom: 0; z-index: 10; background: rgba(0, 0, 0, 0.6); display: flex; align-items: flex-end; }
.sheet { width: 100%; box-sizing: border-box; padding: 36rpx 40rpx calc(40rpx + env(safe-area-inset-bottom)); border-radius: 32rpx 32rpx 0 0; background: #183a2f; border-top: 2rpx solid #d9b45a; display: flex; flex-direction: column; align-items: center; }
.crop { position: relative; overflow: hidden; border-radius: 16rpx; border: 2rpx solid #d9b45a; margin-bottom: 24rpx; }
.crop-img { position: absolute; max-width: none; }
.card-title { font-size: 34rpx; font-weight: 700; color: #f2d27a; }
.card-fact { margin-top: 16rpx; font-size: 28rpx; line-height: 1.7; align-self: stretch; }
.card-fact.dim { color: #9fb8ad; text-align: center; }
.card-lock { margin-top: 16rpx; align-self: stretch; display: flex; flex-direction: column; }
.lock-lead { font-size: 24rpx; color: #9fb8ad; margin-bottom: 8rpx; }
.lock-q { font-size: 26rpx; line-height: 1.7; }
.sheet-btns { margin-top: 32rpx; align-self: stretch; display: flex; }
.btn { flex: 1; height: 84rpx; border-radius: 42rpx; border: 2rpx solid #3a5c50; display: flex; align-items: center; justify-content: center; font-size: 28rpx; color: #dfeae5; }
.btn + .btn { margin-left: 20rpx; }
.btn.gold { background: #d9b45a; border-color: #d9b45a; color: #10261f; font-weight: 700; }
</style>
