// 小音效：全部用 Web Audio 播放。
// 小红书小工具的 zip 不能带音频文件，<audio> 也不能用 data: / blob: 源，
// 所以短音效要么实时合成（playChime），要么把很小的 MP3 以 Base64 放进 JS 再解码（playClip）。
let ctx = null
let current = null // 正在播的片段，连点时先停掉
const buffers = {} // name -> AudioBuffer | 'loading' | 'failed'

function audioCtx() {
  if (ctx) return ctx
  const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)
  if (!AC) return null
  ctx = new AC()
  return ctx
}
// 必须在点击等用户手势里调用，否则浏览器不让出声
function ready() {
  const c = audioCtx()
  if (c && c.state === 'suspended' && c.resume) c.resume()
  return c
}

// 三个上行的小铃音（E6 → A6 → C#7）
export function playChime(volume = 0.25) {
  try {
    const c = ready()
    if (!c) return
    const notes = [[0, 1318.5], [0.07, 1760], [0.14, 2217.5]]
    for (const [at, freq] of notes) {
      const t = c.currentTime + at
      const osc = c.createOscillator()
      const gain = c.createGain()
      osc.type = 'sine'
      osc.frequency.value = freq
      gain.gain.setValueAtTime(0.0001, t)
      gain.gain.exponentialRampToValueAtTime(volume, t + 0.005)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.5)
      osc.connect(gain)
      gain.connect(c.destination)
      osc.start(t)
      osc.stop(t + 0.55)
    }
  } catch (e) {}
}

function startBuffer(c, buf) {
  if (current) { try { current.stop() } catch (e) {} }
  const src = c.createBufferSource()
  src.buffer = buf
  src.connect(c.destination)
  src.start()
  current = src
}

// 播放一段 Base64 的短音频；第一次播放时解码，解码不了就退回铃声
export function playClip(name, base64) {
  try {
    const c = ready()
    if (!c) return
    const b = buffers[name]
    if (b === 'loading') return
    if (b === 'failed') return playChime()
    if (b) return startBuffer(c, b)
    buffers[name] = 'loading'
    const bin = atob(base64)
    const bytes = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
    // 用回调写法：旧版 WebView 的 decodeAudioData 不返回 Promise
    c.decodeAudioData(bytes.buffer, (buf) => {
      buffers[name] = buf
      startBuffer(c, buf)
    }, () => {
      buffers[name] = 'failed'
      playChime()
    })
  } catch (e) {
    buffers[name] = 'failed'
  }
}

export function stopClip() {
  if (current) { try { current.stop() } catch (e) {} current = null }
}

// 很短的一声「嗒」：拼图里碎片滑动时用
export function playTick(volume = 0.12) {
  try {
    const c = ready()
    if (!c) return
    const t = c.currentTime
    const osc = c.createOscillator()
    const gain = c.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(520, t)
    osc.frequency.exponentialRampToValueAtTime(260, t + 0.06)
    gain.gain.setValueAtTime(volume, t)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.08)
    osc.connect(gain)
    gain.connect(c.destination)
    osc.start(t)
    osc.stop(t + 0.1)
  } catch (e) {}
}
