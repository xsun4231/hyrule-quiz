<template>
  <view class="wrap">
    <!-- 小红书容器里没有系统导航栏，自己放一个回主页的入口 -->
    <view class="home-link" @tap="back"><text>{{ cover ? '‹ 换一张封面' : '‹ 返回主页' }}</text></view>

    <!-- ========== 选封面 ========== -->
    <template v-if="!cover">
      <view class="head">
        <image class="head-icon" src="/static/icons/triforce.svg" />
        <view class="head-body">
          <text class="title">封面拼图</text>
          <text class="sub">把打乱的碎片滑回原位，拼好的封面就归你</text>
        </view>
      </view>

      <view class="bar">
        <text class="bar-count">已拼出 {{ ownedCount }} / {{ covers.length }}</text>
        <view class="bar-btn" @tap="pickRandom"><text>随机来一张</text></view>
      </view>

      <view class="grid">
        <view v-for="c in covers" :key="c.key" class="card" :class="{ owned: isOwned(c) }" @tap="open(c)">
          <view class="pic">
            <image class="pic-img" :src="c.src" mode="aspectFill" lazy-load />
            <view v-if="!isOwned(c)" class="lock"><text class="lock-mark">?</text><text class="lock-go">去拼图</text></view>
            <text v-if="best[c.key]" class="best-tag">最佳 {{ best[c.key].moves }} 步</text>
          </view>
          <text class="card-name">{{ isOwned(c) ? c.name : '？？？' }}</text>
        </view>
      </view>
      <text class="foot">拼好一张就能得到那张封面（和兑换所里的是同一张，可以全屏看、保存或设为答题背景）；已经有的封面也可以再拼，刷新自己的最少步数</text>
    </template>

    <!-- ========== 拼图 ========== -->
    <template v-else>
      <view class="stats">
        <image class="thumb" :class="{ hidden: !isOwned(cover) && !solved }" :src="cover.src" mode="aspectFill" />
        <view class="stat"><text class="stat-num">{{ moves }}</text><text class="stat-label">步数</text></view>
        <view class="stat"><text class="stat-num">{{ clock }}</text><text class="stat-label">用时</text></view>
        <view class="stat">
          <text class="stat-num">{{ best[cover.key] ? best[cover.key].moves : '—' }}</text>
          <text class="stat-label">最少步数</text>
        </view>
      </view>

      <view class="board" :class="{ done: solved, numbers }" @touchstart="touchStart" @touchend="touchEnd">
        <view
          v-for="t in tiles"
          :key="t.id"
          class="tile"
          :class="{ last: t.id === BLANK, home: t.pos === t.id }"
          :style="{ transform: `translate(${(t.pos % SIZE) * 100}%, ${Math.floor(t.pos / SIZE) * 100}%)` }"
          @tap="tapTile(t)"
          @touchend="touchTile(t, $event)"
        >
          <view class="tile-in">
            <image
              class="tile-img"
              :src="cover.src"
              mode="aspectFill"
              :style="{ left: `-${(t.id % SIZE) * 100}%`, top: `-${Math.floor(t.id / SIZE) * 100}%` }"
            />
            <text class="tile-num">{{ t.id + 1 }}</text>
          </view>
        </view>
      </view>

      <!-- 拼完 -->
      <view v-if="solved" class="win">
        <text class="win-title">{{ gained ? `获得封面 ${cover.name}！` : `拼好了 ${cover.name}` }}</text>
        <text class="win-sub">{{ moves }} 步 · {{ clock }}{{ newBest ? ' · 刷新最少步数' : '' }}</text>
        <view class="win-btns">
          <button class="btn win-btn" @tap="pickNext">{{ nextLocked ? '再拼一张新的' : '再拼一张' }}</button>
          <button class="btn-ghost win-btn" @tap="preview">全屏查看</button>
        </view>
        <text class="win-note">这张封面已经放进兑换所的收藏里，可以在那里保存到相册或设为答题背景</text>
      </view>
      <template v-else>
        <text class="hint">点一下空位旁边的碎片，或者朝空位的方向划动，把图片拼回原样</text>
        <view class="tools">
          <view class="tool" @tap="restart"><text>重新打乱</text></view>
          <view class="tool" :class="{ on: numbers }" @tap="numbers = !numbers"><text>{{ numbers ? '隐藏数字' : '显示数字提示' }}</text></view>
        </view>
      </template>
    </template>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { onShow, onUnload } from '@dcloudio/uni-app'
import { COVERS } from '../../data/assets.js'
import { PRIZES } from '../../data/prizes.js'
import { wallet, redeem, refreshWallet, formatMs } from '../../utils/wallet.js'
import { storeReady } from '../../utils/store.js'
import { SIZE, BLANK, shuffled, slide, swipe, isSolved, bestOf, recordBest } from '../../utils/puzzle.js'
import { playTick, playChime } from '../../utils/sfx.js'

// 封面和兑换所共用一份：拼好后记到钱包的 owned 里（价格记 0），所以奖品 id 和名字直接取 prizes.js 的
const covers = PRIZES.filter((p) => p.id.indexOf('cover:') === 0).map((p) => ({
  key: p.id.slice(6),
  id: p.id,
  name: p.name,
  src: p.src,
})).filter((c) => COVERS[c.key])

const cover = ref(null) // 正在拼的封面；null = 在选封面
const cells = ref([]) // cells[位置] = 碎片编号
const moves = ref(0)
const elapsed = ref(0) // 毫秒
const solved = ref(false)
const gained = ref(false) // 这次拼完是不是新得到了封面
const newBest = ref(false)
const numbers = ref(false) // 碎片上显示编号
const best = ref({}) // { 封面 key: { moves, ms } }
let startedAt = 0
let timer = null

const isOwned = (c) => c.id in wallet.owned
const ownedCount = computed(() => covers.filter(isOwned).length)
const nextLocked = computed(() => covers.some((c) => !isOwned(c)))
const clock = computed(() => formatMs(elapsed.value))
// 每块碎片现在在哪个位置；没拼完时不画空位那一块
const tiles = computed(() => cells.value
  .map((id, pos) => ({ id, pos }))
  .filter((t) => solved.value || t.id !== BLANK)
  .sort((a, b) => a.id - b.id))

onShow(() => {
  refreshWallet()
  storeReady().then(() => {
    const b = {}
    covers.forEach((c) => { const v = bestOf(c.key); if (v) b[c.key] = v })
    best.value = b
  })
})
onUnload(stopTimer)

function stopTimer() {
  if (timer) clearInterval(timer)
  timer = null
}

function open(c) {
  cover.value = c
  restart()
  uni.pageScrollTo({ scrollTop: 0, duration: 0 })
}

function restart() {
  stopTimer()
  cells.value = shuffled()
  moves.value = 0
  elapsed.value = 0
  solved.value = false
  gained.value = false
  newBest.value = false
  startedAt = 0
}

function back() {
  if (!cover.value) {
    uni.reLaunch({ url: '/pages/index/index' })
    return
  }
  stopTimer()
  cover.value = null
}

function pickFrom(list) {
  const pool = list.filter((c) => !cover.value || c.key !== cover.value.key)
  open(pool[Math.floor(Math.random() * pool.length)] || list[0])
}
// 优先挑还没拼出来的
function pickRandom() {
  const locked = covers.filter((c) => !isOwned(c))
  pickFrom(locked.length ? locked : covers)
}
const pickNext = pickRandom

function apply(res) {
  if (!res || solved.value) return
  if (!startedAt) {
    // 第一次动碎片时开始计时
    startedAt = Date.now()
    timer = setInterval(() => { elapsed.value = Date.now() - startedAt }, 500)
  }
  cells.value = res.cells
  moves.value += res.moved
  playTick()
  if (isSolved(res.cells)) finish()
}

// 点碎片。手机上从 touchend 直接处理（刚划完紧接着点，浏览器有时不给 click），
// 随后补发的 click 要跳过；电脑上用鼠标时只有 click。
let touchedAt = 0
function tapTile(t) {
  if (Date.now() - touchedAt < 500) return
  apply(slide(cells.value, t.pos))
}

// 在棋盘上划动
let sx = 0
let sy = 0
const SWIPE_MIN = 24 // 手指移动不到这么多像素算点击
function touchStart(e) {
  const p = e.touches && e.touches[0]
  if (!p) return
  sx = p.clientX
  sy = p.clientY
}
function touchDelta(e) {
  const p = e.changedTouches && e.changedTouches[0]
  return p ? { dx: p.clientX - sx, dy: p.clientY - sy } : null
}
function touchTile(t, e) {
  const d = touchDelta(e)
  if (!d || Math.max(Math.abs(d.dx), Math.abs(d.dy)) >= SWIPE_MIN) return // 划动交给棋盘处理
  touchedAt = Date.now()
  apply(slide(cells.value, t.pos))
}
function touchEnd(e) {
  const d = touchDelta(e)
  if (!d || Math.max(Math.abs(d.dx), Math.abs(d.dy)) < SWIPE_MIN) return
  touchedAt = Date.now()
  const dir = Math.abs(d.dx) > Math.abs(d.dy) ? (d.dx > 0 ? 'right' : 'left') : (d.dy > 0 ? 'down' : 'up')
  apply(swipe(cells.value, dir))
}

function finish() {
  stopTimer()
  elapsed.value = Date.now() - startedAt
  solved.value = true
  const c = cover.value
  gained.value = !isOwned(c) && redeem(c.id, 0) === 'ok'
  newBest.value = recordBest(c.key, moves.value, elapsed.value)
  best.value = Object.assign({}, best.value, { [c.key]: bestOf(c.key) })
  setTimeout(playChime, 250)
}

function preview() {
  const urls = covers.filter(isOwned).map((c) => c.src)
  uni.previewImage({ urls, current: cover.value.src })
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

.bar { display: flex; align-items: center; justify-content: space-between; padding: 20rpx 28rpx; border-radius: 28rpx; background: #1f4a3b; border: 2rpx solid #d9b45a; }
.bar-count { font-size: 28rpx; color: #f2d27a; font-weight: 700; }
.bar-btn { padding: 10rpx 28rpx; border-radius: 30rpx; background: #d9b45a; color: #10261f; font-size: 26rpx; font-weight: 700; }

.grid { display: flex; flex-wrap: wrap; margin: 32rpx -8rpx 0; }
.card { width: 33.333%; padding: 0 8rpx 20rpx; box-sizing: border-box; display: flex; flex-direction: column; }
.pic { position: relative; width: 100%; padding-top: 133.33%; border-radius: 16rpx; overflow: hidden; background: #183a2f; border: 2rpx solid #24493c; }
.owned .pic { border-color: #d9b45a; }
.pic-img { position: absolute; left: 0; top: 0; width: 100%; height: 100%; }
/* 没拼出来的：糊掉 + 压暗，只看得出大致颜色（和兑换所一样） */
.card:not(.owned) .pic-img { filter: blur(14px) brightness(0.55) saturate(0.6); transform: scale(1.2); }
.lock { position: absolute; left: 0; top: 0; right: 0; bottom: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; }
.lock-mark { font-size: 64rpx; font-weight: 700; color: rgba(242, 210, 122, 0.85); text-shadow: 0 2rpx 10rpx rgba(0, 0, 0, 0.8); }
.lock-go { margin-top: 12rpx; padding: 4rpx 18rpx; border-radius: 24rpx; background: #d9b45a; color: #10261f; font-size: 22rpx; font-weight: 700; }
.best-tag { position: absolute; left: 0; right: 0; bottom: 0; padding: 6rpx 0; background: rgba(16, 38, 31, 0.85); color: #7fe39a; font-size: 20rpx; text-align: center; }
.card-name { margin-top: 8rpx; font-size: 22rpx; text-align: center; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.card:not(.owned) .card-name { opacity: 0.5; }
.foot { margin-top: 24rpx; font-size: 22rpx; opacity: 0.5; text-align: center; }

.stats { display: flex; align-items: center; padding: 16rpx 24rpx; border-radius: 28rpx; background: #1f4a3b; border: 2rpx solid #d9b45a; }
.thumb { width: 81rpx; height: 108rpx; border-radius: 10rpx; border: 2rpx solid #d9b45a; flex-shrink: 0; }
/* 还没得到的封面：原图小样也糊着，免得直接照着拼 */
.thumb.hidden { filter: blur(5px) brightness(0.7); }
.stat { flex: 1; display: flex; flex-direction: column; align-items: center; }
.stat-num { font-size: 40rpx; font-weight: 700; color: #f2d27a; }
.stat-label { margin-top: 2rpx; font-size: 22rpx; opacity: 0.65; }

/* 棋盘 3:4，和封面比例一致 */
.board { position: relative; width: 630rpx; height: 840rpx; margin: 28rpx auto 0; border-radius: 20rpx; background: #0b1b16; border: 4rpx solid #d9b45a; box-sizing: content-box; overflow: hidden; touch-action: none; }
.tile { position: absolute; left: 0; top: 0; width: 33.3333%; height: 33.3333%; transition: transform 0.14s ease-out; }
.tile-in { position: absolute; left: 3rpx; top: 3rpx; right: 3rpx; bottom: 3rpx; border-radius: 12rpx; overflow: hidden; transition: all 0.4s ease-out; }
.tile-img { position: absolute; width: 300%; height: 300%; }
.tile-num { display: none; position: absolute; left: 8rpx; top: 8rpx; min-width: 40rpx; height: 40rpx; line-height: 40rpx; border-radius: 20rpx; background: rgba(16, 38, 31, 0.85); color: #f2d27a; font-size: 24rpx; font-weight: 700; text-align: center; }
.numbers .tile-num { display: block; }
.numbers .tile.home .tile-num { color: #7fe39a; }
/* 拼完：缝隙合上，最后一块淡入 */
/* 往外多盖 1px，免得碎片之间留下细缝 */
.done .tile-in { left: -1px; top: -1px; right: -1px; bottom: -1px; border-radius: 0; }
.done .tile-num { display: none; }
.tile.last { animation: fill 0.7s ease-out; }
@keyframes fill { from { opacity: 0; transform-origin: center; } to { opacity: 1; } }
.board.done { animation: glow 1.2s ease-out; }
@keyframes glow { 0% { box-shadow: 0 0 0 0 rgba(242, 210, 122, 0.9); } 100% { box-shadow: 0 0 0 40rpx rgba(242, 210, 122, 0); } }

.hint { margin-top: 24rpx; font-size: 24rpx; opacity: 0.65; text-align: center; }
.tools { display: flex; justify-content: center; margin-top: 24rpx; }
.tool { margin: 0 12rpx; padding: 14rpx 32rpx; border-radius: 36rpx; border: 2rpx solid #d9b45a; color: #d9b45a; font-size: 26rpx; }
.tool.on { background: #d9b45a; color: #10261f; }

.win { display: flex; flex-direction: column; align-items: center; margin-top: 28rpx; }
.win-title { font-size: 36rpx; font-weight: 700; color: #f2d27a; text-align: center; }
.win-sub { margin-top: 8rpx; font-size: 26rpx; opacity: 0.8; }
.win-btns { display: flex; margin-top: 24rpx; }
.win-btn { margin: 0 12rpx; padding: 0 44rpx; height: 84rpx; line-height: 84rpx; font-size: 28rpx; }
.win-note { margin-top: 20rpx; font-size: 22rpx; opacity: 0.5; text-align: center; }
</style>
