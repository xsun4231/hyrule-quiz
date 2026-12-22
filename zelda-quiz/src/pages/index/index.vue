<template>
  <view class="wrap">
    <!-- #ifdef H5-DOUYIN -->
    <!-- 动态背景：程序绘制的原创风景（brand/scene.js），不接收点击 -->
    <view class="bg"><view ref="sceneHost" class="scene" /><view class="shade soft" /></view>
    <!-- #endif -->
    <!-- #ifndef H5-DOUYIN -->
    <!-- 动态背景：历代作品宣传图轮播（每次打开都重新洗牌；交叉淡入 + 缓慢推拉），只是背景，不接收点击 -->
    <!-- 只挂载上一张 / 当前 / 下一张三张图：封面有二十多张，全部挂载会一次解码所有图片 -->
    <view class="bg">
      <view
        v-for="(c, i) in covers"
        :key="c.id"
        class="slide"
        :class="[i % 2 ? 'pan-b' : 'pan-a', { active: i === cur, prev: i === prevIdx }]"
      >
        <image v-if="isMounted(i)" class="slide-img" :src="c.src" mode="aspectFill" />
        <text class="slide-cap">{{ c.label }}</text>
      </view>
      <view class="shade" />
    </view>
    <!-- #endif -->

    <view class="hero">
      <!-- 排行榜 / 兑换 / 答题记录入口：左上角的小标签，不占版面 -->
      <view class="top-links">
        <!-- #ifndef H5-DOUYIN -->
        <view class="rank-link" @tap="openRank">
          <image class="rank-link-icon" src="/static/icons/rupee.svg" />
          <text>排行榜</text>
        </view>
        <view class="rank-link" @tap="openShop">
          <image class="rank-link-icon" src="/static/icons/sparkle.svg" />
          <text>兑换</text>
        </view>
        <view class="rank-link" @tap="openPuzzle">
          <image class="rank-link-icon" src="/static/icons/triforce.svg" />
          <text>拼图</text>
        </view>
        <view class="rank-link" @tap="openKb">
          <image class="rank-link-icon" src="/static/icons/book.svg" />
          <text>知识库</text>
        </view>
        <!-- #endif -->
        <view class="rank-link" @tap="openHistory">
          <image class="rank-link-icon" src="/static/icons/heart.svg" />
          <text>记录</text>
        </view>
      </view>
      <!-- 漂浮的向导：点一下会弹跳、冒出一句话并叫一声 -->
      <view class="fairy-fly" @tap="callGuide">
        <image :key="callKey" class="fairy-img" :class="{ calling }" :src="BRAND.guideIcon" />
        <view v-if="calling" :key="'b' + callKey" class="fairy-bubble"><text>{{ BRAND.guideCall }}</text></view>
      </view>
      <image class="leaf l1" src="/static/icons/leaf.svg" />
      <image class="leaf l2" src="/static/icons/leaf.svg" />
      <text class="eyebrow">{{ today }} · 每日 10 问</text>
      <text class="title">{{ BRAND.name }}</text>
      <text class="sub">{{ BRAND.sub }}</text>
      <!-- 卢比钱包（只是展示，不是按钮） -->
      <view class="wallet">
        <image class="wallet-rupee" :src="BRAND.coinIcon" />
        <text class="wallet-total">{{ wallet.balance }}</text>
        <text class="wallet-note">{{ wallet.today === null ? `今日首答可得${BRAND.coin}` : `今日已得 ${wallet.today} ${BRAND.coin}` }}{{ wallet.todayMs ? ` · 用时 ${formatMs(wallet.todayMs)}` : '' }}</text>
      </view>
    </view>

    <!-- 封面唯一的入口：屏幕正中央的三角力量纹章 -->
    <view class="emblem" :class="{ pressed }" @tap="start" @touchstart="pressed = true" @touchend="pressed = false" @touchcancel="pressed = false">
      <view class="halo" />
      <!-- #ifdef H5-DOUYIN -->
      <image class="triforce" :src="BRAND.emblem" mode="aspectFit" />
      <text class="emblem-hint">触碰罗盘，开始冒险</text>
      <!-- #endif -->
      <!-- #ifndef H5-DOUYIN -->
      <image class="triforce" src="/static/icons/triforce.svg" mode="aspectFit" />
      <text class="emblem-hint">触碰三角力量，开始冒险</text>
      <!-- #endif -->
    </view>

    <text class="disclaimer">{{ BRAND.disclaimer }}</text>
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { BRAND } from '../../brand/index.js'
// #ifdef H5-DOUYIN
import { onReady, onShow, onHide, onUnload } from '@dcloudio/uni-app'
import { startScene } from '../../brand/scene.js'
import { playChime, stopClip } from '../../utils/sfx.js'
// #endif
// #ifndef H5-DOUYIN
import { onShow, onHide, onUnload } from '@dcloudio/uni-app'
// #endif
import { todayKey } from '../../utils/quiz.js'
import { wallet, formatMs, refreshWallet } from '../../utils/wallet.js'
// #ifndef H5-DOUYIN
import { COVERS } from '../../data/assets.js'
import { gameLabel } from '../../data/games.js'
import { FAIRY_CALL } from '../../data/fairy-call.js'
import { playClip, stopClip } from '../../utils/sfx.js'
// #endif

const today = ref(todayKey())
onShow(() => {
  // 放着不关、过了换日时间再回来时，把日期和今日卢比刷新
  if (today.value === todayKey()) return
  today.value = todayKey()
  refreshWallet()
})
const pressed = ref(false)
let leaving = false

// #ifdef H5-DOUYIN
// ---- 动态风景 ----
const sceneHost = ref(null)
let scene = null
onReady(() => {
  const h = sceneHost.value
  scene = startScene((h && h.$el) || h)
})
onShow(() => { if (scene) scene.play() })
onHide(() => { if (scene) scene.pause() })
onUnload(() => { if (scene) scene.stop(); scene = null })
// #endif

// #ifndef H5-DOUYIN
// ---- 封面轮播 ----
const SLIDE_MS = 6000 // 每张停留时间；淡入淡出 1.5s 写在样式里
function coverSrc(id) {
  // #ifdef H5
  return `./static/covers/${id}.webp`
  // #endif
  // #ifndef H5
  return `/static/covers/${id}.webp`
  // #endif
}
// Fisher–Yates 洗牌：每次打开小程序（页面创建时）顺序都不一样，第一张也是随机的
function shuffle(list) {
  const a = list.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
const covers = shuffle(Object.entries(COVERS)).map(([id, c]) => ({
  id,
  src: coverSrc(id),
  label: c.label || gameLabel(c.game),
}))
const cur = ref(0)
const prevIdx = ref(-1)
// 上一张（还在淡出）、当前、下一张（提前加载，切换时不闪黑）
function isMounted(i) {
  const n = covers.length
  return i === cur.value || i === prevIdx.value || i === (cur.value + 1) % n
}
let timer = null
function nextSlide() {
  prevIdx.value = cur.value
  cur.value = (cur.value + 1) % covers.length
}
function play() {
  if (timer || covers.length < 2) return
  timer = setInterval(nextSlide, SLIDE_MS)
}
function pause() {
  if (timer) clearInterval(timer)
  timer = null
}
onShow(play)
onHide(pause)
onUnload(pause)
// #endif

// ---- 点击向导（妖精 / 小灯笼）：弹跳 + 气泡 + 音效 ----
const CALL_MS = 1700 // 气泡停留时间，和样式里 bubble 动画时长一致
const calling = ref(false)
const callKey = ref(0) // 连点时换 key，让弹跳和气泡动画从头再来
let callTimer = null
function callGuide() {
  callKey.value++
  calling.value = true
  clearTimeout(callTimer)
  callTimer = setTimeout(() => { calling.value = false }, CALL_MS)
  // 音效放不出来（静音、容器不支持）也不影响动画和文字
  // #ifdef H5-DOUYIN
  playChime()
  // #endif
  // #ifndef H5-DOUYIN
  playClip('fairy-call', FAIRY_CALL)
  // #endif
}
function stopGuide() {
  clearTimeout(callTimer)
  calling.value = false
  stopClip()
}
onHide(stopGuide)
onUnload(stopGuide)

function go(url) {
  if (leaving) return
  leaving = true
  uni.navigateTo({ url, complete: () => { leaving = false } })
}
// #ifndef H5-DOUYIN
const openRank = () => go('/pages/rank/rank')
const openShop = () => go('/pages/shop/shop')
const openPuzzle = () => go('/pages/puzzle/puzzle')
const openKb = () => go('/pages/kb/kb')
// #endif
const openHistory = () => go('/pages/history/history')

function start() {
  if (leaving) return
  leaving = true
  uni.navigateTo({ url: '/pages/quiz/quiz?mode=mix', complete: () => { leaving = false } })
}
</script>

<style scoped>
.wrap { position: relative; padding: 80rpx 48rpx 60rpx; display: flex; flex-direction: column; min-height: 100vh; box-sizing: border-box; overflow: hidden; }

/* ---- 动态背景 ---- */
.bg { position: fixed; left: 0; top: 0; right: 0; bottom: 0; z-index: 0; overflow: hidden; background: #0e2119; pointer-events: none; }
.slide { position: absolute; left: 0; top: 0; right: 0; bottom: 0; opacity: 0; transition: opacity 1.5s ease-in-out; }
.slide.active { opacity: 1; }
.slide.prev { opacity: 0; }
.slide-img { position: absolute; left: 0; top: 0; width: 100%; height: 100%; transform: scale(1.12); }
/* active 和 prev 用同一个动画名，切换时推拉不会跳回原位 */
.pan-a.active .slide-img, .pan-a.prev .slide-img { animation: pan-a 7.6s linear forwards; }
.pan-b.active .slide-img, .pan-b.prev .slide-img { animation: pan-b 7.6s linear forwards; }
@keyframes pan-a { from { transform: scale(1.14) translate(-2%, 1%); } to { transform: scale(1.02) translate(1%, -1%); } }
@keyframes pan-b { from { transform: scale(1.02) translate(1%, -1%); } to { transform: scale(1.14) translate(-2%, 1%); } }
.slide-cap { position: absolute; left: 0; right: 0; bottom: 130rpx; text-align: center; font-size: 22rpx; letter-spacing: 4rpx; color: rgba(255, 255, 255, 0.75); text-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.8); }
/* 压暗：上方保证标题可读，中间留出纹章的光，下方托住说明文字 */
.shade { position: absolute; left: 0; top: 0; right: 0; bottom: 0; background: linear-gradient(to bottom, rgba(10, 26, 20, 0.88) 0%, rgba(10, 26, 20, 0.55) 26%, rgba(10, 26, 20, 0.45) 50%, rgba(10, 26, 20, 0.6) 74%, rgba(10, 26, 20, 0.9) 100%); }

/* #ifdef H5-DOUYIN */
.scene { position: absolute; left: 0; top: 0; right: 0; bottom: 0; }
.shade.soft { background: linear-gradient(to bottom, rgba(8, 18, 34, 0.62) 0%, rgba(8, 18, 34, 0.15) 34%, rgba(8, 18, 34, 0) 60%, rgba(8, 18, 34, 0.6) 100%); }
/* #endif */

.hero { position: relative; z-index: 1; display: flex; flex-direction: column; text-align: center; align-items: center; }
.title, .sub, .eyebrow { text-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.7); }
.top-links { position: absolute; left: 0; top: -64rpx; display: flex; }
.rank-link + .rank-link { margin-left: 10rpx; }
.rank-link { display: flex; align-items: center; padding: 8rpx 18rpx 8rpx 12rpx; border-radius: 30rpx; background: rgba(16, 38, 31, 0.75); border: 2rpx solid rgba(217, 180, 90, 0.7); font-size: 24rpx; color: #f2d27a; white-space: nowrap; flex-shrink: 0; }
.rank-link-icon { width: 30rpx; height: 30rpx; margin-right: 6rpx; }
.fairy-fly { position: absolute; z-index: 2; right: 0; top: -30rpx; width: 96rpx; height: 96rpx; animation: fly 3.2s ease-in-out infinite; }
.fairy-img { display: block; width: 96rpx; height: 96rpx; }
.fairy-img.calling { animation: fairy-call 0.7s ease-out; }
@keyframes fairy-call { 0% { transform: scale(1); } 18% { transform: scale(1.45) rotate(-14deg); } 36% { transform: scale(0.9) rotate(10deg); } 54% { transform: scale(1.25) rotate(-8deg); } 72% { transform: scale(0.97) rotate(4deg); } 100% { transform: scale(1); } }
/* 气泡在向导左侧，尾巴朝右；跟着向导一起飘 */
.fairy-bubble { position: absolute; right: 100rpx; top: 18rpx; padding: 10rpx 22rpx; border-radius: 26rpx; background: #f4fbff; color: #17406b; font-size: 28rpx; font-weight: 700; line-height: 1.4; white-space: nowrap; box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.45); transform-origin: right center; animation: bubble 1.7s ease-out forwards; pointer-events: none; }
.fairy-bubble text { white-space: nowrap; }
.fairy-bubble::after { content: ''; position: absolute; right: -14rpx; top: 50%; margin-top: -10rpx; border-style: solid; border-width: 10rpx 0 10rpx 16rpx; border-color: transparent transparent transparent #f4fbff; }
@keyframes bubble { 0% { opacity: 0; transform: scale(0.3); } 10% { opacity: 1; transform: scale(1.12); } 18% { transform: scale(1); } 82% { opacity: 1; transform: scale(1); } 100% { opacity: 0; transform: scale(0.9) translateY(-10rpx); } }
@keyframes fly { 0%, 100% { transform: translate(0, 0) rotate(-6deg); } 25% { transform: translate(-30rpx, 16rpx) rotate(4deg); } 50% { transform: translate(-8rpx, 36rpx) rotate(-2deg); } 75% { transform: translate(14rpx, 12rpx) rotate(6deg); } }
.leaf { position: absolute; width: 44rpx; height: 44rpx; opacity: 0.85; animation: sway 2.6s ease-in-out infinite; }
.l1 { left: 10rpx; top: 150rpx; }
.l2 { right: 60rpx; top: 250rpx; width: 32rpx; height: 32rpx; animation-delay: -1.2s; }
@keyframes sway { 0%, 100% { transform: rotate(-12deg); } 50% { transform: rotate(12deg) translateY(-6rpx); } }
.eyebrow { color: #d9b45a; font-size: 26rpx; letter-spacing: 2rpx; }
.title { font-size: 60rpx; font-weight: 700; margin: 16rpx 0; }
.sub { font-size: 26rpx; opacity: 0.7; }
.wallet { display: flex; align-items: center; margin-top: 28rpx; padding: 8rpx 24rpx 8rpx 14rpx; border-radius: 40rpx; background: #183a2f; }
.wallet-rupee { width: 36rpx; height: 36rpx; margin-right: 8rpx; }
.wallet-total { font-size: 30rpx; font-weight: 700; margin-right: 16rpx; }
.wallet-note { font-size: 22rpx; color: #d9b45a; }

/* 纹章固定在屏幕正中央 */
.emblem { position: fixed; z-index: 2; left: 50%; top: 50%; width: 420rpx; margin-left: -210rpx; margin-top: -210rpx; display: flex; flex-direction: column; align-items: center; }
.halo { position: absolute; left: 50%; top: 190rpx; width: 460rpx; height: 460rpx; margin: -230rpx 0 0 -230rpx; border-radius: 50%; background: radial-gradient(circle, rgba(242, 201, 76, 0.45) 0%, rgba(242, 201, 76, 0.12) 45%, rgba(242, 201, 76, 0) 70%); animation: glow 2.4s ease-in-out infinite; }
@keyframes glow { 0%, 100% { opacity: 0.55; transform: scale(0.92); } 50% { opacity: 1; transform: scale(1.06); } }
.triforce { position: relative; width: 420rpx; height: 370rpx; animation: hover 3s ease-in-out infinite; }
@keyframes hover { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-14rpx); } }
.emblem.pressed .triforce { transform: scale(0.94); animation: none; }
.emblem-hint { position: relative; margin-top: 36rpx; font-size: 26rpx; color: #f2d27a; letter-spacing: 4rpx; text-shadow: 0 2rpx 10rpx rgba(0, 0, 0, 0.9); animation: blink 2.4s ease-in-out infinite; }
@keyframes blink { 0%, 100% { opacity: 0.5; } 50% { opacity: 1; } }

.disclaimer { position: relative; z-index: 1; margin-top: auto; text-align: center; font-size: 22rpx; opacity: 0.55; }

/* #ifdef H5-DOUYIN */
/* 横屏：标题靠左、罗盘靠右 */
@media (orientation: landscape) and (max-height: 560px) {
  .hero { width: 50%; padding-top: 24px; }
  .emblem { left: 75%; margin-top: -116px; }
  .emblem-hint { margin-top: 10px; }
}
/* #endif */
</style>
