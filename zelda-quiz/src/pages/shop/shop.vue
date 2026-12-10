<template>
  <view class="wrap">
    <!-- 小红书容器里没有系统导航栏，自己放一个回主页的入口 -->
    <view class="home-link" @tap="goHome"><text>‹ 返回主页</text></view>

    <view class="head">
      <image class="head-icon" src="/static/icons/rupee.svg" />
      <view class="head-body">
        <text class="title">卢比兑换所</text>
        <text class="sub">用答题攒下的卢比，兑换塞尔达收藏</text>
      </view>
    </view>

    <!-- 余额 -->
    <view class="purse">
      <view class="purse-main">
        <text class="purse-label">可用</text>
        <image class="purse-rupee" src="/static/icons/rupee.svg" />
        <text class="purse-num" :class="{ bump }">{{ wallet.balance }}</text>
      </view>
      <text class="purse-note">累计获得 {{ wallet.total }} · 已花 {{ wallet.spent }}</text>
    </view>
    <text v-if="!wallet.total" class="tip">每天第一次答题，答对一题得 1 卢比</text>

    <view v-for="b in BATCHES" :key="b.id" class="batch">
      <view class="batch-head">
        <text class="batch-name">{{ b.name }}</text>
        <text class="batch-count">已收集 {{ ownedCount(b) }} / {{ b.items.length }}</text>
      </view>
      <text class="batch-note">{{ b.note }}</text>

      <view class="grid">
        <view
          v-for="it in b.items"
          :key="it.id"
          class="card"
          :class="{ owned: isOwned(it), fresh: fresh === it.id }"
          @tap="tapItem(b, it)"
        >
          <view class="pic">
            <image class="pic-img" :src="it.src" mode="aspectFill" lazy-load />
            <view v-if="!isOwned(it)" class="lock">
              <text class="lock-mark">?</text>
              <view class="price" :class="{ short: wallet.balance < it.price }">
                <image class="price-rupee" src="/static/icons/rupee.svg" />
                <text>{{ it.price }}</text>
              </view>
            </view>
          </view>
          <text class="card-name">{{ isOwned(it) ? it.name : '？？？' }}</text>
        </view>
      </view>
    </view>

    <text class="foot">兑换记录随卢比存档同步；兑换不影响排行榜（排行榜按累计获得的卢比算）</text>
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { wallet, redeem, refreshWallet } from '../../utils/wallet.js'
import { BATCHES } from '../../data/prizes.js'

const fresh = ref('') // 刚兑换的那张，播一下揭开动画
const bump = ref(false)
let busy = false

onShow(() => refreshWallet())

const isOwned = (it) => it.id in wallet.owned
const ownedCount = (b) => b.items.filter(isOwned).length

function goHome() {
  uni.reLaunch({ url: '/pages/index/index' })
}

function tapItem(b, it) {
  if (busy) return
  if (isOwned(it)) {
    // 全屏看：可以左右滑动看这一批里已经换到的所有图
    const urls = b.items.filter(isOwned).map((x) => x.src)
    uni.previewImage({ urls, current: it.src })
    return
  }
  if (wallet.balance < it.price) {
    uni.showToast({ title: `还差 ${it.price - wallet.balance} 卢比，明天再来答题吧`, icon: 'none' })
    return
  }
  busy = true
  uni.showModal({
    title: '兑换封面',
    content: `花 ${it.price} 卢比揭开这张封面？（当前 ${wallet.balance} 卢比）`,
    confirmText: '兑换',
    cancelText: '再想想',
    success: (r) => {
      if (!r.confirm) return
      const res = redeem(it.id, it.price)
      if (res === 'ok') {
        fresh.value = it.id
        bump.value = true
        setTimeout(() => { bump.value = false }, 600)
        uni.showToast({ title: `获得 ${it.name}！`, icon: 'none' })
      } else if (res === 'poor') {
        uni.showToast({ title: '卢比不够了', icon: 'none' })
      }
    },
    complete: () => { busy = false },
  })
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

.purse { display: flex; align-items: center; justify-content: space-between; padding: 24rpx 32rpx; border-radius: 28rpx; background: #1f4a3b; border: 2rpx solid #d9b45a; }
.purse-main { display: flex; align-items: center; }
.purse-label { font-size: 26rpx; opacity: 0.75; margin-right: 14rpx; }
.purse-rupee { width: 40rpx; height: 40rpx; margin-right: 8rpx; }
.purse-num { font-size: 44rpx; font-weight: 700; color: #f2d27a; }
.purse-num.bump { animation: bump 0.6s ease-out; }
@keyframes bump { 0% { transform: scale(1); } 30% { transform: scale(0.8); color: #ff9c7a; } 100% { transform: scale(1); } }
.purse-note { font-size: 22rpx; opacity: 0.65; }
.tip { margin-top: 16rpx; font-size: 24rpx; color: #d9b45a; text-align: center; }

.batch { margin-top: 40rpx; }
.batch-head { display: flex; align-items: baseline; justify-content: space-between; }
.batch-name { font-size: 32rpx; font-weight: 700; }
.batch-count { font-size: 24rpx; color: #d9b45a; }
.batch-note { display: block; margin: 8rpx 0 20rpx; font-size: 22rpx; opacity: 0.6; }

.grid { display: flex; flex-wrap: wrap; margin: 0 -8rpx; }
.card { width: 33.333%; padding: 0 8rpx 20rpx; box-sizing: border-box; display: flex; flex-direction: column; }
.pic { position: relative; width: 100%; padding-top: 160%; border-radius: 16rpx; overflow: hidden; background: #183a2f; border: 2rpx solid #24493c; }
.owned .pic { border-color: #d9b45a; }
.pic-img { position: absolute; left: 0; top: 0; width: 100%; height: 100%; }
/* 没换到的：糊掉 + 压暗，只看得出大致颜色 */
.card:not(.owned) .pic-img { filter: blur(14px) brightness(0.55) saturate(0.6); transform: scale(1.2); }
.fresh .pic-img { animation: reveal 0.9s ease-out; }
@keyframes reveal { from { filter: blur(14px) brightness(0.55); transform: scale(1.2); } to { filter: none; transform: scale(1); } }
.lock { position: absolute; left: 0; top: 0; right: 0; bottom: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; }
.lock-mark { font-size: 64rpx; font-weight: 700; color: rgba(242, 210, 122, 0.85); text-shadow: 0 2rpx 10rpx rgba(0, 0, 0, 0.8); }
.price { display: flex; align-items: center; margin-top: 12rpx; padding: 4rpx 16rpx 4rpx 10rpx; border-radius: 24rpx; background: #d9b45a; color: #10261f; font-size: 24rpx; font-weight: 700; }
.price.short { background: rgba(16, 38, 31, 0.85); color: #9fb8ad; border: 2rpx solid #3a5c50; }
.price-rupee { width: 26rpx; height: 26rpx; margin-right: 4rpx; }
.card-name { margin-top: 8rpx; font-size: 22rpx; text-align: center; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.card:not(.owned) .card-name { opacity: 0.5; }

.foot { margin-top: 24rpx; font-size: 22rpx; opacity: 0.5; text-align: center; }
</style>
