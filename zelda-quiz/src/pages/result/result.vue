<template>
  <view class="wrap">
    <view v-if="loaded && !result" class="empty"><text>还没有成绩，先去答题吧</text></view>
    <template v-else-if="result">
      <view v-if="persona" class="reveal">
        <text class="reveal-eyebrow">✦ 今天的你是 ✦</text>
        <view class="avatar-wrap">
          <image v-if="persona.image" class="avatar-img" :src="persona.image" mode="aspectFit" />
          <view v-else class="avatar" :style="{ background: persona.color }">
            <text class="avatar-glyph">{{ persona.glyph }}</text>
          </view>
          <image class="spark s1" src="/static/icons/sparkle.svg" />
          <image class="spark s2" src="/static/icons/sparkle.svg" />
        </view>
        <text class="reveal-title">「{{ persona.title }}」</text>
        <text class="reveal-who">{{ persona.who }} · {{ persona.line }}</text>
        <text v-if="personaFrom" class="reveal-from">出自{{ personaFrom }}</text>
      </view>
      <!-- 卢比结算：每天第一次答题才计入钱包 -->
      <view class="earn">
        <image class="earn-rupee" :src="BRAND.coinIcon" />
        <text v-if="result.counted">今日获得 <text class="earn-num">+{{ result.earned }}</text> {{ BRAND.coin }} · 用时 {{ formatMs(result.ms) }} · 钱包共 {{ wallet.balance }}</text>
        <text v-else>练习不计{{ BRAND.coin }} · 钱包共 {{ wallet.balance }}，明天再来领</text>
      </view>
      <!-- 速度榜：当天第一次答题的平均每题用时 -->
      <text v-if="speedLine" class="speed-line">{{ speedLine }}</text>
      <!-- 成绩单：左右滑动切换风格，两侧露出相邻的卡片提示可以滑 -->
      <swiper
        class="cards"
        :current="themeIndex"
        previous-margin="70rpx"
        next-margin="70rpx"
        :circular="true"
        @change="onSwipe"
      >
        <swiper-item v-for="key in THEME_KEYS" :key="key">
          <view class="slide" :class="{ side: key !== theme }">
            <image v-if="imgs[key]" class="card" :src="imgs[key]" mode="widthFix" />
            <view v-else class="card placeholder"><text>正在生成成绩单…</text></view>
          </view>
        </swiper-item>
      </swiper>


      <!-- #ifdef H5-DOUYIN -->
      <!-- 互动空间没有相册 / 发布接口：卡片放大给用户自己截屏 -->
      <button class="btn" :disabled="!img" @tap="zoom = true">放大成绩单（可截屏保存）</button>
      <!-- #endif -->
      <!-- #ifdef H5 -->
      <!-- #ifndef H5-DOUYIN -->
      <button class="btn" :disabled="!img || busy" @tap="publish">带成绩单发布笔记</button>
      <button class="btn-ghost share" :disabled="!img || busy" @tap="save">保存到相册</button>
      <!-- 排行榜：只在小红书 9.51+ 且已授权昵称时出现 -->
      <button v-if="rankOn" class="btn-ghost share" @tap="openRank">排行榜（卢比 / 速度）</button>
      <!-- #endif -->
      <!-- #endif -->
      <!-- #ifndef H5 -->
      <button class="btn" :disabled="!img" @tap="save">保存成绩单到相册</button>
      <!-- #endif -->
      <!-- #ifdef MP -->
      <button class="btn-ghost share" open-type="share">分享给好友</button>
      <!-- #endif -->
      <button class="btn-ghost share" @tap="openHistory">我的答题记录</button>
      <button class="btn-ghost share" @tap="goHome">回到主页</button>
      <!-- #ifndef H5-DOUYIN -->
      <text class="tip">晒出你的今日成绩，看看谁是真正的勇者</text>
      <!-- #endif -->
    </template>

    <!-- #ifdef H5-DOUYIN -->
    <view v-if="zoom" class="zoom" @tap="zoom = false">
      <image class="zoom-img" :src="img" mode="aspectFit" />
      <text class="zoom-tip">点击任意处关闭</text>
    </view>
    <!-- #endif -->

    <!-- 绘制用画布，放在屏幕外 -->
    <canvas
      canvas-id="card"
      id="card"
      class="offscreen"
      :style="{ width: CARD_W + 'px', height: CARD_H + 'px' }"
    />
  </view>
</template>

<script setup>
import { ref, computed, getCurrentInstance } from 'vue'
import { BRAND } from '../../brand/index.js'
// #ifdef H5-DOUYIN
import { onLoad, onReady } from '@dcloudio/uni-app'
// #endif
// #ifndef H5-DOUYIN
import { onLoad, onReady, onShareAppMessage } from '@dcloudio/uni-app'
// #endif
import { loadResult } from '../../utils/quiz.js'
import { personaOf } from '../../utils/persona.js'
import { SERIES, gameLabel } from '../../data/games.js'
import { storeReady, getItem, setItem } from '../../utils/store.js'
import { wallet, formatMs } from '../../utils/wallet.js'
import { available as rankAvailable, SPEED_MIN_CORRECT } from '../../utils/leaderboard.js'
import { drawCard, CARD_W, CARD_H, CARD_SCALE, THEMES, DEFAULT_THEME } from '../../utils/card.js'
// #ifdef H5
// #ifndef H5-DOUYIN
import { saveImage, postNoteWithImage } from '../../utils/xhs.js'
// #endif
// #endif

const THEME_KEY = 'zq_card_theme'
const inst = getCurrentInstance()
const result = ref(null)
const loaded = ref(false)
const THEME_KEYS = Object.keys(THEMES)
const imgs = ref({}) // 每种风格各渲染一张
const theme = ref(DEFAULT_THEME)
const themeIndex = computed(() => THEME_KEYS.indexOf(theme.value))
const img = computed(() => imgs.value[theme.value] || '')
const busy = ref(false)
// #ifdef H5-DOUYIN
const zoom = ref(false)
// #endif
const persona = computed(() => (result.value ? personaOf(result.value) : null))
const personaFrom = computed(() => {
  const g = persona.value && persona.value.game
  return g && g !== SERIES ? gameLabel(g) : ''
})

let pageReady = false
let dataReady = false
const rankOn = ref(false)
const speedLine = computed(() => {
  const s = result.value && result.value.speed
  if (!s) return ''
  if (s.ok) return `平均每题 ${s.sec.toFixed(1)} 秒${rankOn.value ? ' · 已计入速度榜' : ''}`
  if (s.reason === 'accuracy' && rankOn.value) return `答对 ${SPEED_MIN_CORRECT} 题以上才能上速度榜`
  return ''
})

// #ifndef H5-DOUYIN
function openRank() {
  uni.navigateTo({ url: '/pages/rank/rank' })
}
// #endif

function openHistory() {
  uni.navigateTo({ url: '/pages/history/history' })
}

onLoad(() => {
  rankAvailable().then((ok) => { rankOn.value = ok })
  storeReady().then(() => {
    result.value = loadResult()
    const saved = getItem(THEME_KEY)
    if (saved && THEMES[saved]) theme.value = saved
    loaded.value = true
    dataReady = true
    if (pageReady) render()
  })
})

onReady(() => {
  pageReady = true
  if (dataReady) render()
})

function pickTheme(key) {
  if (key === theme.value) return
  theme.value = key
  setItem(THEME_KEY, key)
}

function onSwipe(e) {
  pickTheme(THEME_KEYS[e.detail.current])
}

// 三种风格共用一块画布，依次渲染：当前风格先出图，其余随后
function render() {
  if (!result.value) return
  const order = [theme.value, ...THEME_KEYS.filter((k) => k !== theme.value)]
  const next = () => {
    const key = order.shift()
    if (key) renderOne(key, next)
  }
  next()
}

function renderOne(key, done) {
  const ctx = uni.createCanvasContext('card', inst.proxy)
  drawCard(ctx, result.value, key)
  ctx.draw(false, () => {
    // 部分平台 draw 回调后需要稍等再导出
    setTimeout(() => {
      uni.canvasToTempFilePath({
        canvasId: 'card',
        width: CARD_W,
        height: CARD_H,
        destWidth: CARD_W * CARD_SCALE,
        destHeight: CARD_H * CARD_SCALE,
        fileType: 'png',
        success: (res) => {
          imgs.value = Object.assign({}, imgs.value, { [key]: res.tempFilePath })
          done()
        },
        fail: (err) => {
          console.error(err)
          uni.showToast({ title: '成绩单生成失败', icon: 'none' })
          done()
        },
      }, inst.proxy)
    }, 100)
  })
}

// #ifndef H5-DOUYIN
function shareText() {
  const r = result.value
  const p = personaOf(r)
  return {
    title: `${BRAND.short} ${r.correct}/${r.total}「${p.title}」`,
    content: `今天的海拉鲁知识检定我答对了 ${r.correct}/${r.total} 题，被认证为「${p.title}」（${p.who}）！${p.line}\n你是海拉鲁的哪位角色？\n在小红书搜索小工具「${BRAND.name}」就能来答题～\n#${BRAND.name} #塞尔达传说 #塞尔达`,
  }
}
// #endif

// #ifdef H5
// #ifndef H5-DOUYIN
const NOT_IN_APP = '请在小红书 App 中打开小工具使用'

async function publish() {
  if (!img.value || busy.value) return
  busy.value = true
  const { title, content } = shareText()
  const r = await postNoteWithImage(img.value, title, content)
  busy.value = false
  if (r === 'unsupported') uni.showToast({ title: NOT_IN_APP, icon: 'none' })
  else if (r === 'fail') uni.showToast({ title: '没能打开发布页，请稍后再试', icon: 'none' })
}

async function save() {
  if (!img.value || busy.value) return
  busy.value = true
  const r = await saveImage(img.value)
  busy.value = false
  if (r === 'ok') uni.showToast({ title: '已保存到相册' })
  else if (r === 'unsupported') uni.showToast({ title: NOT_IN_APP, icon: 'none' })
  else uni.showToast({ title: '保存失败，请检查相册权限', icon: 'none' })
}
// #endif
// #endif

// #ifndef H5
function save() {
  if (!img.value) return
  uni.saveImageToPhotosAlbum({
    filePath: img.value,
    success: () => uni.showToast({ title: '已保存到相册' }),
    fail: (err) => {
      if (/auth|deny/i.test(err.errMsg || '')) {
        uni.showModal({
          title: '需要相册权限',
          content: '请在设置中允许保存到相册',
          confirmText: '去设置',
          success: (r) => r.confirm && uni.openSetting && uni.openSetting(),
        })
      } else {
        uni.showToast({ title: '保存失败，请稍后再试', icon: 'none' })
      }
    },
  })
}
// #endif

function goHome() {
  uni.reLaunch({ url: '/pages/index/index' })
}

// #ifndef H5-DOUYIN
onShareAppMessage(() => {
  const r = result.value
  const title = r
    ? `我在今日海拉鲁知识检定答对 ${r.correct}/${r.total}，是「${personaOf(r).title}」！你是哪位角色？`
    : '海拉鲁知识检定 · 每日 10 问'
  return { title, path: '/pages/index/index', imageUrl: img.value || undefined }
})
// #endif
</script>

<style scoped>
.wrap { overflow-x: hidden; padding: 40rpx 48rpx 60rpx; display: flex; flex-direction: column; align-items: center; min-height: 100vh; box-sizing: border-box; }
.empty { margin-top: 200rpx; opacity: 0.6; }
.reveal { display: flex; flex-direction: column; align-items: center; margin-bottom: 36rpx; animation: reveal 0.6s cubic-bezier(.2,1.4,.4,1) both; }
@keyframes reveal { from { transform: scale(0.6); opacity: 0; } to { transform: none; opacity: 1; } }
.reveal-eyebrow { font-size: 24rpx; color: #d9b45a; letter-spacing: 4rpx; }
.avatar-wrap { position: relative; width: 200rpx; height: 200rpx; margin: 20rpx 0 12rpx; display: flex; align-items: center; justify-content: center; }
.avatar { width: 168rpx; height: 168rpx; border-radius: 50%; border: 8rpx solid #fff; display: flex; align-items: center; justify-content: center; box-shadow: 0 10rpx 30rpx rgba(0,0,0,0.35); animation: bob 2s ease-in-out infinite; }
.avatar-img { width: 200rpx; height: 200rpx; animation: bob 2s ease-in-out infinite; }
.avatar-glyph { color: #fff; font-size: 80rpx; font-weight: 700; }
@keyframes bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-10rpx); } }
.spark { position: absolute; width: 40rpx; height: 40rpx; animation: twinkle 1.4s ease-in-out infinite; }
.s1 { right: 0; top: 10rpx; }
.s2 { left: 6rpx; bottom: 20rpx; width: 28rpx; height: 28rpx; animation-delay: -0.7s; }
@keyframes twinkle { 0%, 100% { transform: scale(0.7) rotate(0); opacity: 0.6; } 50% { transform: scale(1.15) rotate(25deg); opacity: 1; } }
.reveal-title { font-size: 44rpx; font-weight: 800; color: #f3ead2; }
.reveal-who { margin-top: 10rpx; font-size: 24rpx; opacity: 0.75; text-align: center; padding: 0 20rpx; line-height: 1.6; }
.reveal-from { margin-top: 4rpx; font-size: 22rpx; opacity: 0.5; }
.cards { width: 750rpx; height: 830rpx; margin-bottom: 24rpx; flex-shrink: 0; }
.slide { display: flex; justify-content: center; padding-top: 8rpx; transition: transform 0.3s, opacity 0.3s; }
.slide.side { transform: scale(0.9); opacity: 0.55; }
.card { width: 590rpx; border-radius: 20rpx; box-shadow: 0 12rpx 30rpx rgba(0,0,0,0.4); }
.placeholder { height: 786rpx; display: flex; align-items: center; justify-content: center; background: #183a2f; opacity: 0.7; }
.btn, .btn-ghost { width: 600rpx; }
.share { margin-top: 24rpx; }
.tip { margin-top: 28rpx; font-size: 24rpx; opacity: 0.55; }
.earn { display: flex; align-items: center; justify-content: center; margin: 8rpx 0 24rpx; font-size: 26rpx; color: #f3ead2; }
.speed-line { margin: -12rpx 0 24rpx; font-size: 24rpx; color: #d9b45a; }
.earn-rupee { width: 36rpx; height: 36rpx; margin-right: 10rpx; }
.earn-num { color: #7fe39a; font-weight: 700; }
/* #ifdef H5-DOUYIN */
.zoom { position: fixed; z-index: 20; left: 0; top: 0; right: 0; bottom: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; background: rgba(6, 14, 12, 0.94); }
.zoom-img { width: 92%; height: 84%; }
.zoom-tip { margin-top: 16px; font-size: 13px; opacity: 0.6; }
/* #endif */
.offscreen { position: fixed; left: -9999px; top: 0; }
</style>
