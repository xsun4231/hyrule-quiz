<script>
import { initWallet } from './utils/wallet.js'
export default {
  onLaunch() {
    initWallet()
  },
}
</script>

<style>
page {
  /* #ifdef H5 */
  /* 小工具容器的导航栏/安全区：先普通值，再容器变量与 env() */
  padding-top: 0;
  padding-top: var(--safe-area-inset-top, env(safe-area-inset-top, 0px));
  -webkit-touch-callout: none;
  -webkit-tap-highlight-color: transparent;
  /* #endif */
  background: #10261f;
  color: #f3ead2;
  font-family: -apple-system, 'PingFang SC', 'Helvetica Neue', sans-serif;
}
.btn {
  background: #d9b45a;
  color: #10261f;
  border-radius: 48rpx;
  font-size: 32rpx;
  font-weight: 600;
  border: none;
  box-shadow: 0 8rpx 0 #9c7b2c;
}
.btn::after { border: none; }
.btn:active { transform: translateY(6rpx); box-shadow: 0 2rpx 0 #9c7b2c; }
.btn-ghost {
  background: transparent;
  color: #d9b45a;
  border: 2rpx solid #d9b45a;
  border-radius: 48rpx;
  font-size: 30rpx;
}
.btn-ghost::after { border: none; }
</style>
