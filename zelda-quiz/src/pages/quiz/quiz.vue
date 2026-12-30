<template>
  <!-- 答完后点屏幕任意空白处也能进下一题（选项和按钮自己拦住冒泡） -->
  <view class="wrap" v-if="cur" @tap="tapBlank">
    <!-- #ifndef H5-DOUYIN -->
    <!-- 语言菜单打开时，点别处只关菜单，不会误选选项 -->
    <view v-if="langMenu" class="lang-mask" @tap.stop="closeLangMenu" />
    <!-- #endif -->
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
      <text class="count">{{ ui('count')(idx + 1, list.length) }}<text v-if="ready && !counting" class="practice">{{ practiceNote }}</text></text>
      <!-- #ifndef H5-DOUYIN -->
      <!-- 语言切换：题干、选项、解析换成日文 / 英文（用的是日版、美版里的官方名称）。
           一个按钮显示当前语言：点一下换下一种，长按弹出菜单直接选 -->
      <view class="lang-box">
        <view class="lang-btn" :class="{ open: langMenu }" @tap.stop="tapLang" @touchstart="pressLang" @touchend="releaseLang" @touchcancel="releaseLang" @touchmove="releaseLang">
          <text>{{ langLabel }}</text>
          <text class="lang-caret">▾</text>
        </view>
        <view v-if="langMenu" class="lang-menu" @tap.stop>
          <view v-for="l in LANGS" :key="l.id" class="lang-item" :class="{ on: lang === l.id }" @tap.stop="pickLang(l.id)">
            <text>{{ l.name }}</text>
          </view>
        </view>
      </view>
      <!-- #endif -->
      <!-- 钱包余额；只有每天第一次答题答对才 +1 -->
      <view class="rupees">
        <image class="rupee" :src="BRAND.coinIcon" />
        <text>{{ wallet.balance }}</text>
        <text v-if="gain" class="gain">+1</text>
      </view>
    </view>

    <!-- 题目里常说“本作”，所以答题前就标出作品 -->
    <!-- 做成一枚标签：作品代表色只用在圆点和描边上，文字用浅色，暗色的代表色也看得清 -->
    <view class="q-head">
      <view v-if="gameTag" class="q-game" :style="{ borderColor: gameTag.color }">
        <view class="q-game-dot" :style="{ background: gameTag.color }" />
        <text class="q-game-name">{{ gameTag.name }}</text>
      </view>
      <view class="timer" :class="{ stopped: picked !== null }">
        <image class="timer-icon" src="/static/icons/clock.svg" />
        <text class="timer-num">{{ ui('seconds')(formatSeconds(elapsed)) }}</text>
      </view>
    </view>
    <text class="question">{{ cur.q }}</text>

    <view class="options">
      <template v-for="(opt, i) in cur.options" :key="i">
        <view class="opt" :class="optClass(i)" @tap.stop="choose(i)">
          <text class="opt-key">{{ 'ABCD'[i] }}</text>
          <text class="opt-text">{{ opt }}</text>
          <!-- 答完后围观角色站到正确选项的右边，轻轻晃动 -->
          <image v-if="showCast(i)" class="cast" :src="gameTag.cast.image" mode="aspectFit" />
        </view>
        <!-- 说明紧跟在正确选项下面 -->
        <text v-if="picked !== null && i === cur.answer && cur.explain" class="opt-explain">{{ cur.explain }}</text>
      </template>
    </view>

    <view v-if="picked !== null" class="feedback">
      <view class="fb-head">
        <image class="fairy" :src="BRAND.guideIcon" />
        <text class="fb-title" :class="picked === cur.answer ? 'ok' : 'ng'">{{ reaction }}</text>
      </view>
      <!-- #ifdef KB -->
      <!-- 知识库：这一题点亮了挂毯上的新图块 -->
      <view v-if="lit" class="lit" @tap.stop="openLit">
        <image class="lit-icon" src="/static/icons/sparkle.svg" />
        <text class="lit-text">点亮了{{ litGame }}挂毯：{{ lit.item.title }}</text>
        <text class="lit-go">查看 ›</text>
      </view>
      <!-- #endif -->
      <button class="btn next" @tap.stop="next">{{ isLast ? ui('result') : ui('next') }}</button>
      <text class="tap-hint">{{ ui('tapHint') }}</text>
    </view>
  </view>
  <view v-else class="wrap empty"><text>{{ ui('empty') }}</text></view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { BRAND } from '../../brand/index.js'
import { onLoad, onUnload } from '@dcloudio/uni-app'
import { buildDailyQuiz, saveResult, todayKey, isGameMode, formatSeconds } from '../../utils/quiz.js'
import { markKnown } from '../../utils/known.js'
import { storeReady } from '../../utils/store.js'
import { quizBgSrc } from '../../utils/quizbg.js'
import { wallet, canEarn, beginDailyRun, addRupee, recordFinish, syncWallet } from '../../utils/wallet.js'
import { speedOf, submitSpeed } from '../../utils/leaderboard.js'
import { recordAnswer, recordFinish as recordHistoryFinish } from '../../utils/history.js'
import { personaOf } from '../../utils/persona.js'
import { gameOf } from '../../data/games.js'
import { castFor } from '../../data/cast.js'
import { LANGS, lang, setLang, nextLang, loadLang, localize, gameName, ui } from '../../utils/lang.js'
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
const lit = ref(null) // 这一题新点亮的挂毯图块 { game, item }
// 语言按钮：点按换下一种，长按出菜单。长按自己计时（各容器的 longpress 事件不一定可靠）；
// 长按松手时还会补发一次点击，用时间挡掉
const langMenu = ref(false)
const langLabel = computed(() => (LANGS.find((l) => l.id === lang.value) || LANGS[0]).label)
let langPressAt = 0
function tapLang() {
  if (Date.now() - langPressAt < 500) return
  if (langMenu.value) { langMenu.value = false; return }
  nextLang()
}
const LONG_PRESS_MS = 450
let langTimer = null
function pressLang() {
  clearTimeout(langTimer)
  langTimer = setTimeout(() => {
    langTimer = null
    langPressAt = Date.now()
    langMenu.value = true
  }, LONG_PRESS_MS)
}
function releaseLang() {
  clearTimeout(langTimer)
  langTimer = null
  // 菜单是这次长按打开的：从松手那一刻起再挡一会儿补发的点击
  if (langMenu.value && langPressAt) langPressAt = Date.now()
}
function closeLangMenu() {
  if (Date.now() - langPressAt < 500) return
  langMenu.value = false
}
function pickLang(id) {
  setLang(id)
  langMenu.value = false
}

// 答完后的那句反应：记下是哪一类的第几句，切换语言时同一句话跟着换
const react = ref(null) // { kind: 'ok' | 'ng' | 'evil' | 'silly', n: 随机数 }
const bgSrc = ref('')
let startAt = 0
let qStartAt = 0
const elapsed = ref(0)
let tickTimer = null
function stopTimer() {
  clearInterval(tickTimer)
  tickTimer = null
}
function startTimer(at) {
  stopTimer()
  qStartAt = at
  elapsed.value = 0
  tickTimer = setInterval(() => { elapsed.value = Date.now() - qStartAt }, 100)
}
let answeredAt = 0
let leaving = false
// 刚答完的那一下点击不算“继续”，免得手快连点把反馈直接跳过
const BLANK_TAP_DELAY = 400

const { okLines: OK_LINES, ngLines: NG_LINES, evilLines: EVIL_LINES, sillyLines: SILLY_LINES } = BRAND

// 当前题目，按所选语言显示（选项顺序、正确答案位置不随语言变化）
const cur = computed(() => localize(list.value[idx.value], lang.value))
const reaction = computed(() => {
  if (!react.value) return ''
  const { kind, n } = react.value
  let lines
  if (lang.value === 'zh') {
    lines = { ok: OK_LINES, ng: NG_LINES, evil: EVIL_LINES, silly: SILLY_LINES }[kind]
    // 练习轮不发卢比，不说“获得 1 卢比”
    if (kind === 'ok' && !counting.value) lines = OK_LINES.filter((l) => l.indexOf(BRAND.coin) < 0)
  } else {
    lines = ui(kind === 'ok' && !counting.value ? 'okPlain' : kind)
  }
  return lines[Math.floor(n * lines.length)]
})
// 题目上方标出作品；答完后正确选项上站一个该作品的角色
const gameTag = computed(() => {
  const g = cur.value && gameOf(cur.value.game)
  if (!g) return null
  return {
    name: gameName(g.id, lang.value),
    color: g.color,
    cast: castFor(g.id, cur.value.id),
  }
})
const isLast = computed(() => idx.value === list.value.length - 1)

onLoad((opts) => {
  mode.value = opts.mode || 'mix'
  startAt = Date.now()
  // 挑战本作要先读完答对记录才知道哪些题没答对过，所以等存档读完再出题
  if (!isGameMode(mode.value)) {
    list.value = buildDailyQuiz(mode.value)
    startTimer(startAt)
  }
  storeReady().then(() => {
    if (isGameMode(mode.value)) {
      list.value = buildDailyQuiz(mode.value)
      startAt = Date.now()
      startTimer(startAt)
    }
    // 挑战本作是练习，不算卢比
    counting.value = canEarn(runDate) && !isGameMode(mode.value)
    ready.value = true
    bgSrc.value = quizBgSrc()
    loadLang()
  })
})

// 中途退出也把已得的卢比同步上云
onUnload(() => {
  clearTimeout(langTimer)
  stopTimer()
  if (counting.value && answers.length && !leaving) syncWallet()
})

function choose(i) {
  if (picked.value !== null) return
  picked.value = i
  answeredAt = Date.now()
  stopTimer()
  elapsed.value = answeredAt - qStartAt
  const ok = i === cur.value.answer
  const vibe = cur.value.vibes[i] || ''
  marks.value.push(ok)
  answers.push({ ok, ms: elapsed.value, vibe, game: cur.value.game })
  // 今天的第一次答题从答第一题开始算；另一处刚领过就转为练习
  if (counting.value && answers.length === 1 && !beginDailyRun(runDate)) counting.value = false
  // 答题记录：只记当天第一次答题，每答一题存一次（中途退出也留得住）
  if (counting.value) recordAnswer(runDate, list.value.length, cur.value, i)
  // 知识库：答对就记下来，点亮了挂毯上的新图块时在反馈里提示
  lit.value = ok && ready.value ? markKnown(cur.value.id)[0] || null : null
  react.value = { kind: ok ? 'ok' : vibe === 'evil' ? 'evil' : vibe === 'silly' ? 'silly' : 'ng', n: Math.random() }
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
  return g ? ` · 练习 · 挑战${gameName(g.id)}` : ui('practice').replace('{coin}', BRAND.coin)
})
// #ifdef KB
const litGame = computed(() => (lit.value ? gameName(lit.value.game, 'zh') : ''))
function openLit() {
  if (!lit.value) return
  uni.navigateTo({ url: `/pages/kb/tapestry?game=${lit.value.game}&focus=${lit.value.item.id}` })
}
// #endif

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
    startTimer(Date.now())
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

// 围观角色只出现在正确选项上
function showCast(i) {
  return picked.value !== null && i === cur.value.answer && !!(gameTag.value && gameTag.value.cast)
}

function optClass(i) {
  if (picked.value === null) return ''
  if (i === cur.value.answer) return showCast(i) ? 'right has-cast' : 'right'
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
.lang-box { position: relative; z-index: 10; margin-left: auto; margin-right: 16rpx; flex-shrink: 0; }
.lang-btn { display: flex; align-items: center; justify-content: center; min-width: 84rpx; padding: 6rpx 18rpx; border-radius: 30rpx; background: #183a2f; border: 2rpx solid #2f5a4a; color: #d9b45a; font-size: 24rpx; font-weight: 700; }
.lang-btn:active, .lang-btn.open { background: #24493c; }
.lang-caret { margin-left: 6rpx; font-size: 18rpx; opacity: 0.7; }
.lang-mask { position: fixed; left: 0; top: 0; right: 0; bottom: 0; z-index: 9; }
.lang-menu { position: absolute; right: 0; top: 100%; margin-top: 12rpx; min-width: 200rpx; padding: 8rpx; border-radius: 24rpx; background: #183a2f; border: 2rpx solid #2f5a4a; box-shadow: 0 12rpx 32rpx rgba(0, 0, 0, 0.45); animation: rise 0.15s ease-out; }
.lang-item { padding: 18rpx 24rpx; border-radius: 16rpx; font-size: 28rpx; color: #f3ead2; }
.lang-item.on { background: #d9b45a; color: #10261f; font-weight: 700; }
.rupees { position: relative; display: flex; align-items: center; padding: 6rpx 20rpx 6rpx 12rpx; border-radius: 30rpx; background: #183a2f; font-size: 26rpx; font-weight: 700; }
.rupee { width: 34rpx; height: 34rpx; margin-right: 8rpx; }
.gain { position: absolute; right: -10rpx; top: -30rpx; color: #7fe39a; font-size: 26rpx; animation: gain 0.7s ease-out forwards; }
@keyframes gain { from { transform: translateY(10rpx); opacity: 1; } to { transform: translateY(-24rpx); opacity: 0; } }
.q-head { display: flex; align-items: center; justify-content: space-between; margin-top: 32rpx; }
.timer { display: flex; align-items: center; flex-shrink: 0; margin-left: auto; padding: 10rpx 0 10rpx 20rpx; color: #d9b45a; }
.timer.stopped { color: #f3ead2; }
.timer-icon { width: 30rpx; height: 30rpx; margin-right: 10rpx; }
.timer-num { font-size: 30rpx; font-weight: 700; line-height: 1.35; font-variant-numeric: tabular-nums; }
.q-game { display: inline-flex; align-items: center; min-width: 0; box-sizing: border-box; padding: 10rpx 26rpx 10rpx 20rpx; border-radius: 36rpx; background: rgba(24, 58, 47, 0.92); border: 3rpx solid #2f5a4a; }
.q-game-dot { width: 18rpx; height: 18rpx; border-radius: 50%; margin-right: 14rpx; flex-shrink: 0; }
.q-game-name { font-size: 30rpx; font-weight: 700; line-height: 1.35; color: #f3ead2; }
.q-head + .question { margin-top: 20rpx; }
.question { display: block; font-size: 40rpx; font-weight: 600; line-height: 1.5; margin: 32rpx 0 48rpx; }
.options { display: flex; flex-direction: column; }
.opt { position: relative; margin-bottom: 24rpx; display: flex; align-items: center; padding: 28rpx 32rpx; border-radius: 36rpx; background: #183a2f; border: 3rpx solid #24493c; box-shadow: 0 6rpx 0 #0b1c16; transition: transform 0.1s; }
.opt:active { transform: translateY(4rpx) scale(0.98); box-shadow: 0 2rpx 0 #0b1c16; }
.opt-key { width: 48rpx; height: 48rpx; line-height: 48rpx; text-align: center; border-radius: 50%; background: #10261f; color: #d9b45a; font-size: 24rpx; margin-right: 24rpx; flex-shrink: 0; }
.opt-text { font-size: 30rpx; }
.opt.right { border-color: #6fcf8f; background: #1e4a35; animation: pop 0.35s ease-out; }
.opt.wrong { border-color: #e0675a; background: #4a2420; animation: shake 0.35s ease-in-out; }
@keyframes pop { 0% { transform: scale(1); } 50% { transform: scale(1.05); } 100% { transform: scale(1); } }
@keyframes shake { 0%, 100% { transform: translateX(0); } 25% { transform: translateX(-12rpx); } 75% { transform: translateX(12rpx); } }
.opt.dim { opacity: 0.45; }
.feedback { margin-top: 24rpx; display: flex; flex-direction: column; animation: rise 0.3s ease-out; }
@keyframes rise { from { transform: translateY(20rpx); opacity: 0; } to { transform: none; opacity: 1; } }
.fb-head { display: flex; align-items: center; }
.fairy { width: 64rpx; height: 64rpx; margin-right: 12rpx; animation: bob 1.6s ease-in-out infinite; }
@keyframes bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-10rpx); } }
.fb-title { font-size: 34rpx; font-weight: 700; }
.fb-title.ok { color: #6fcf8f; }
.fb-title.ng { color: #e0675a; }
/* 角色站在正确选项右侧，头顶略高出选项；先蹦出来，再小幅左右摇晃 */
.opt.has-cast { padding-right: 172rpx; }
.cast { position: absolute; right: 28rpx; bottom: 6rpx; width: 128rpx; height: 128rpx; transform-origin: 50% 100%; pointer-events: none; animation: peek 0.45s cubic-bezier(.2,1.5,.4,1) both, sway 2.4s ease-in-out 0.45s infinite; }
@keyframes peek { from { transform: translateY(30rpx) scale(0.6); opacity: 0; } to { transform: none; opacity: 1; } }
@keyframes sway { 0%, 100% { transform: translateY(0) rotate(0deg); } 25% { transform: translateY(-6rpx) rotate(-4deg); } 75% { transform: translateY(-4rpx) rotate(4deg); } }
.opt-explain { display: block; margin: -8rpx 8rpx 28rpx; padding-left: 24rpx; border-left: 4rpx solid #6fcf8f; font-size: 26rpx; opacity: 0.8; line-height: 1.6; animation: rise 0.3s ease-out; }
.next { margin-top: 40rpx; width: 100%; }
.tap-hint { margin-top: 16rpx; text-align: center; font-size: 22rpx; opacity: 0.45; }
.lit { display: flex; align-items: center; margin-top: 20rpx; padding: 16rpx 22rpx; border-radius: 20rpx; background: rgba(217, 180, 90, 0.16); border: 2rpx solid #d9b45a; }
.lit-icon { width: 32rpx; height: 32rpx; flex-shrink: 0; margin-right: 10rpx; }
.lit-text { flex: 1; min-width: 0; font-size: 24rpx; color: #f2d27a; }
.lit-go { margin-left: 12rpx; font-size: 24rpx; color: #d9b45a; }
</style>
