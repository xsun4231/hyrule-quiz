<template>
  <!-- 答完后点屏幕任意空白处也能进下一题（选项和按钮自己拦住冒泡） -->
  <view class="wrap" v-if="cur" @tap="tapBlank">
    <!-- 背景图：在卢比兑换所把兑换到的图设为答题背景；没设就是默认纯色。压暗一层保证文字看得清，不接收点击 -->
    <view v-if="bgSrc" class="bg">
      <image class="bg-img" :src="bgSrc" mode="aspectFill" />
      <view class="bg-shade" />
    </view>
    <view class="hearts">
      <image
        v-for="(r, i) in list"
        :key="i"
        class="heart"
        :class="{ beat: i === idx && picked === null }"
        :src="heartSrc(i)"
      />
    </view>
    <view class="topline">
      <text class="count">第 {{ idx + 1 }} / {{ list.length }} 题<text v-if="ready && !counting" class="practice"> · {{ practiceNote }}</text></text>
      <!-- 钱包余额；只有每天第一次答题答对才 +1 -->
      <view class="rupees">
        <image class="rupee" :src="BRAND.coinIcon" />
        <text>{{ wallet.balance }}</text>
        <text v-if="gain" class="gain">+1</text>
      </view>
    </view>

    <!-- 题目里常说“本作”，所以答题前就标出作品 -->
    <view v-if="gameTag" class="q-game" :style="{ color: gameTag.color }"><text>{{ gameTag.name }}</text></view>
    <text class="question">{{ cur.q }}</text>

    <view class="options">
      <view
        v-for="(opt, i) in cur.options"
        :key="i"
        class="opt"
        :class="optClass(i)"
        @tap.stop="choose(i)"
      >
        <text class="opt-key">{{ 'ABCD'[i] }}</text>
        <text class="opt-text">{{ opt }}</text>
      </view>
    </view>

    <view v-if="picked !== null" class="feedback">
      <view class="fb-head">
        <image class="fairy" :src="BRAND.guideIcon" />
        <text class="fb-title" :class="picked === cur.answer ? 'ok' : 'ng'">{{ reaction }}</text>
      </view>
      <view v-if="gameTag" class="source">
        <image v-if="gameTag.cast" class="cast" :src="gameTag.cast.image" mode="aspectFit" />
        <view class="source-body">
          <view class="game-tag" :style="{ borderColor: gameTag.color, color: gameTag.color }">
            <text>{{ gameTag.label }}</text>
          </view>
          <text v-if="gameTag.cast" class="cast-name">{{ gameTag.cast.name }} 来围观了</text>
        </view>
      </view>
      <text v-if="cur.explain" class="fb-explain">{{ cur.explain }}</text>
      <!-- #ifndef H5-DOUYIN -->
      <!-- 知识库：这一题点亮了挂毯上的新图块 -->
      <view v-if="lit" class="lit" @tap.stop="openLit">
        <image class="lit-icon" src="/static/icons/sparkle.svg" />
        <text class="lit-text">点亮了{{ litGame }}挂毯：{{ lit.item.title }}</text>
        <text class="lit-go">查看 ›</text>
      </view>
      <!-- #endif -->
      <button class="btn next" @tap.stop="next">{{ isLast ? '查看成绩单' : '下一题' }}</button>
      <text class="tap-hint">点击空白处也可以继续</text>
    </view>
  </view>
  <view v-else class="wrap empty"><text>{{ ready ? '今天这个题组还没有题目' : '' }}</text></view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { BRAND } from '../../brand/index.js'
import { onLoad, onUnload } from '@dcloudio/uni-app'
import { buildDailyQuiz, saveResult, todayKey, isGameMode } from '../../utils/quiz.js'
import { markKnown } from '../../utils/known.js'
import { storeReady } from '../../utils/store.js'
import { quizBgSrc } from '../../utils/quizbg.js'
import { wallet, canEarn, beginDailyRun, addRupee, recordFinish, syncWallet } from '../../utils/wallet.js'
import { speedOf, submitSpeed } from '../../utils/leaderboard.js'
import { recordAnswer, recordFinish as recordHistoryFinish } from '../../utils/history.js'
import { personaOf } from '../../utils/persona.js'
import { gameOf, gameLabel, SERIES } from '../../data/games.js'
import { castFor } from '../../data/cast.js'
// #ifdef H5
import { vibrateLight } from '../../utils/xhs.js'
// #endif

const mode = ref('mix')
const list = ref([])
const idx = ref(0)
const picked = ref(null)
const marks = ref([]) // true / false per answered question
const answers = [] // { ok, ms, vibe }，给角色评价用
const gain = ref(false)
const ready = ref(false) // 本地存档读完之后才知道这一轮算不算卢比
const counting = ref(false) // 这一轮是不是今天的第一次答题
const runDate = todayKey() // 跨零点答题时仍按开始那天记账
let earned = 0
const reaction = ref('')
const lit = ref(null) // 这一题新点亮的挂毯图块 { game, item }
const bgSrc = ref('')
let startAt = 0
let qStartAt = 0
let answeredAt = 0
let leaving = false
// 刚答完的那一下点击不算“继续”，免得手快连点把反馈直接跳过
const BLANK_TAP_DELAY = 400

const { okLines: OK_LINES, ngLines: NG_LINES, evilLines: EVIL_LINES, sillyLines: SILLY_LINES } = BRAND
const pickLine = (arr) => arr[Math.floor(Math.random() * arr.length)]

const cur = computed(() => list.value[idx.value])
// 答完后显示这道题出自哪部作品
const gameTag = computed(() => {
  const g = cur.value && gameOf(cur.value.game)
  if (!g) return null
  const series = g.id === SERIES
  return {
    name: series ? '系列常识' : gameLabel(g.id),
    label: series ? '系列通用知识' : `出自${gameLabel(g.id)} · ${g.year}`,
    color: g.color,
    cast: castFor(g.id, cur.value.id),
  }
})
const isLast = computed(() => idx.value === list.value.length - 1)

onLoad((opts) => {
  mode.value = opts.mode || 'mix'
  startAt = Date.now()
  qStartAt = startAt
  // 挑战本作要先读完答对记录才知道哪些题没答对过，所以等存档读完再出题
  if (!isGameMode(mode.value)) list.value = buildDailyQuiz(mode.value)
  storeReady().then(() => {
    if (isGameMode(mode.value)) list.value = buildDailyQuiz(mode.value)
    // 挑战本作是练习，不算卢比
    counting.value = canEarn(runDate) && !isGameMode(mode.value)
    ready.value = true
    bgSrc.value = quizBgSrc()
  })
})

// 中途退出也把已得的卢比同步上云
onUnload(() => {
  if (counting.value && answers.length && !leaving) syncWallet()
})

function choose(i) {
  if (picked.value !== null) return
  picked.value = i
  answeredAt = Date.now()
  const ok = i === cur.value.answer
  const vibe = cur.value.vibes[i] || ''
  marks.value.push(ok)
  answers.push({ ok, ms: Date.now() - qStartAt, vibe, game: cur.value.game })
  // 今天的第一次答题从答第一题开始算；另一处刚领过就转为练习
  if (counting.value && answers.length === 1 && !beginDailyRun(runDate)) counting.value = false
  // 答题记录：只记当天第一次答题，每答一题存一次（中途退出也留得住）
  if (counting.value) recordAnswer(runDate, list.value.length, cur.value, i)
  // 知识库：答对就记下来，点亮了挂毯上的新图块时在反馈里提示
  lit.value = ok && ready.value ? markKnown(cur.value.id)[0] || null : null
  const okLines = counting.value ? OK_LINES : OK_LINES.filter((l) => l.indexOf(BRAND.coin) < 0)
  reaction.value = pickLine(ok ? okLines : vibe === 'evil' ? EVIL_LINES : vibe === 'silly' ? SILLY_LINES : NG_LINES)
  if (ok && counting.value) {
    addRupee(runDate)
    earned++
    gain.value = true
    setTimeout(() => { gain.value = false }, 700)
  }
  // #ifdef H5
  vibrateLight()
  // #endif
  // #ifndef H5
  uni.vibrateShort && uni.vibrateShort({ fail() {} })
  // #endif
}

const practiceNote = computed(() => {
  const g = isGameMode(mode.value) && gameOf(mode.value.slice(5))
  return g ? `练习 · 挑战《${g.zh}》` : `练习（今日${BRAND.coin}已领）`
})
const litGame = computed(() => (lit.value ? gameLabel(lit.value.game) : ''))
function openLit() {
  if (!lit.value) return
  uni.navigateTo({ url: `/pages/kb/tapestry?game=${lit.value.game}&focus=${lit.value.item.id}` })
}

function tapBlank() {
  if (picked.value === null) return
  if (Date.now() - answeredAt < BLANK_TAP_DELAY) return
  next()
}

function next() {
  if (picked.value === null || leaving) return
  if (!isLast.value) {
    idx.value++
    picked.value = null
    qStartAt = Date.now()
    return
  }
  leaving = true
  // 用时：从进入答题到答完第 10 题（不含看最后一题反馈的时间）
  const ms = answeredAt - startAt
  // 当天第一次答题完成：用时存进存档（中途退出过的那天不会走到这里）
  if (counting.value) recordFinish(runDate, ms)
  // 速度榜：当天第一次完整答完、答对够多才上榜（规则见 leaderboard.js）
  const speed = counting.value ? speedOf(answers) : null
  if (speed && speed.ok) submitSpeed(speed.sec)
  const result = {
    date: runDate,
    mode: mode.value,
    total: list.value.length,
    correct: marks.value.filter(Boolean).length,
    marks: marks.value.slice(),
    answers: answers.slice(),
    ms,
    counted: counting.value, // 是不是今天的第一次答题（算卢比、记用时）
    earned: counting.value ? earned : 0,
    speed, // { ok, sec } | { ok: false, reason } | null（练习轮）
  }
  saveResult(result)
  if (counting.value) recordHistoryFinish(runDate, ms, personaOf(result).id)
  if (counting.value) syncWallet()
  uni.redirectTo({ url: '/pages/result/result' })
}

function heartSrc(i) {
  if (i < marks.value.length) return marks.value[i] ? '/static/icons/heart.svg' : '/static/icons/heart-broken.svg'
  return i === idx.value ? '/static/icons/heart-cur.svg' : '/static/icons/heart-empty.svg'
}

function optClass(i) {
  if (picked.value === null) return ''
  if (i === cur.value.answer) return 'right'
  if (i === picked.value) return 'wrong'
  return 'dim'
}
</script>

<style scoped>
.wrap { position: relative; z-index: 0; padding: 48rpx; min-height: 100vh; box-sizing: border-box; }
.bg { position: fixed; left: 0; top: 0; right: 0; bottom: 0; z-index: -1; overflow: hidden; background: #10261f; pointer-events: none; }
.bg-img { width: 100%; height: 100%; }
.bg-shade { position: absolute; left: 0; top: 0; right: 0; bottom: 0; background: linear-gradient(to bottom, rgba(10, 26, 20, 0.82) 0%, rgba(10, 26, 20, 0.7) 45%, rgba(10, 26, 20, 0.86) 100%); }
.empty { display: flex; align-items: center; justify-content: center; opacity: 0.6; }
.hearts { display: flex; justify-content: space-between; }
.heart { width: 52rpx; height: 52rpx; }
.heart.beat { animation: beat 0.9s ease-in-out infinite; }
@keyframes beat { 0%, 100% { transform: scale(1); } 15% { transform: scale(1.22); } 30% { transform: scale(0.96); } 45% { transform: scale(1.12); } }
.topline { display: flex; align-items: center; justify-content: space-between; margin-top: 24rpx; }
.count { font-size: 24rpx; color: #d9b45a; }
.practice { opacity: 0.6; }
.rupees { position: relative; display: flex; align-items: center; padding: 6rpx 20rpx 6rpx 12rpx; border-radius: 30rpx; background: #183a2f; font-size: 26rpx; font-weight: 700; }
.rupee { width: 34rpx; height: 34rpx; margin-right: 8rpx; }
.gain { position: absolute; right: -10rpx; top: -30rpx; color: #7fe39a; font-size: 26rpx; animation: gain 0.7s ease-out forwards; }
@keyframes gain { from { transform: translateY(10rpx); opacity: 1; } to { transform: translateY(-24rpx); opacity: 0; } }
.q-game { margin-top: 32rpx; font-size: 24rpx; font-weight: 700; letter-spacing: 2rpx; }
.q-game + .question { margin-top: 8rpx; }
.question { display: block; font-size: 40rpx; font-weight: 600; line-height: 1.5; margin: 32rpx 0 48rpx; }
.options { display: flex; flex-direction: column; }
.opt + .opt { margin-top: 24rpx; }
.opt { display: flex; align-items: center; padding: 28rpx 32rpx; border-radius: 36rpx; background: #183a2f; border: 3rpx solid #24493c; box-shadow: 0 6rpx 0 #0b1c16; transition: transform 0.1s; }
.opt:active { transform: translateY(4rpx) scale(0.98); box-shadow: 0 2rpx 0 #0b1c16; }
.opt-key { width: 48rpx; height: 48rpx; line-height: 48rpx; text-align: center; border-radius: 50%; background: #10261f; color: #d9b45a; font-size: 24rpx; margin-right: 24rpx; flex-shrink: 0; }
.opt-text { font-size: 30rpx; }
.opt.right { border-color: #6fcf8f; background: #1e4a35; animation: pop 0.35s ease-out; }
.opt.wrong { border-color: #e0675a; background: #4a2420; animation: shake 0.35s ease-in-out; }
@keyframes pop { 0% { transform: scale(1); } 50% { transform: scale(1.05); } 100% { transform: scale(1); } }
@keyframes shake { 0%, 100% { transform: translateX(0); } 25% { transform: translateX(-12rpx); } 75% { transform: translateX(12rpx); } }
.opt.dim { opacity: 0.45; }
.feedback { margin-top: 48rpx; display: flex; flex-direction: column; animation: rise 0.3s ease-out; }
@keyframes rise { from { transform: translateY(20rpx); opacity: 0; } to { transform: none; opacity: 1; } }
.fb-head { display: flex; align-items: center; }
.fairy { width: 64rpx; height: 64rpx; margin-right: 12rpx; animation: bob 1.6s ease-in-out infinite; }
@keyframes bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-10rpx); } }
.fb-title { font-size: 34rpx; font-weight: 700; }
.fb-title.ok { color: #6fcf8f; }
.fb-title.ng { color: #e0675a; }
.source { display: flex; align-items: center; margin-top: 16rpx; }
.cast { width: 112rpx; height: 112rpx; margin-right: 16rpx; flex-shrink: 0; animation: peek 0.45s cubic-bezier(.2,1.5,.4,1) both; }
@keyframes peek { from { transform: translateY(30rpx) scale(0.6); opacity: 0; } to { transform: none; opacity: 1; } }
.source-body { display: flex; flex-direction: column; align-items: flex-start; }
.game-tag { padding: 4rpx 20rpx; border: 2rpx solid; border-radius: 30rpx; font-size: 22rpx; }
.cast-name { margin-top: 8rpx; font-size: 22rpx; opacity: 0.6; }
.fb-explain { font-size: 26rpx; opacity: 0.75; margin-top: 12rpx; line-height: 1.6; }
.next { margin-top: 40rpx; width: 100%; }
.tap-hint { margin-top: 16rpx; text-align: center; font-size: 22rpx; opacity: 0.45; }
.lit { display: flex; align-items: center; margin-top: 20rpx; padding: 16rpx 22rpx; border-radius: 20rpx; background: rgba(217, 180, 90, 0.16); border: 2rpx solid #d9b45a; }
.lit-icon { width: 32rpx; height: 32rpx; flex-shrink: 0; margin-right: 10rpx; }
.lit-text { flex: 1; min-width: 0; font-size: 24rpx; color: #f2d27a; }
.lit-go { margin-left: 12rpx; font-size: 24rpx; color: #d9b45a; }
</style>
