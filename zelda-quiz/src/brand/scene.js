// 抖音版首页动态背景：一块画布，全程序绘制的原创旷野风景（清晨 → 白天 → 黄昏 → 夜晚循环），
// 有星空、云、远山、树线、风车、飘起的小灯笼；点屏幕会把附近的灯笼吹开。

const PHASES = [
  // 天顶, 天底, 远山, 近山, 树线, 地面, 光点, 星星亮度
  ['#27406a', '#f2a98a', '#7c6f95', '#4f5a7c', '#2c4257', '#1b2c3a', '#ffd9a0', 0.15],
  ['#3f8fc0', '#cfeadf', '#86b3b8', '#5c957f', '#356a56', '#1f4638', '#fff3c8', 0],
  ['#3a2a5c', '#f0774f', '#8a4f6e', '#5c3a5e', '#33284a', '#1d1a30', '#ffc27a', 0.3],
  ['#0a1330', '#27406a', '#1f3357', '#172847', '#0f1d35', '#0a1424', '#ffe2a0', 1],
]
const PHASE_MS = 12000
const TAU = Math.PI * 2

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]
const TABLE = PHASES.map((p) => p.map((v) => (typeof v === 'string' ? hex(v) : v)))
const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k))
const css = (c, a) => (a === undefined ? `rgb(${c})` : `rgba(${c},${a})`)

function rand(seed) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) / 2147483647)
}

export function startScene(host) {
  const canvas = document.createElement('canvas')
  canvas.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;display:block'
  host.appendChild(canvas)
  const ctx = canvas.getContext('2d')
  const still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  let W = 0, H = 0, raf = 0, last = 0
  let t = 2.3 * PHASE_MS // 从黄昏开始，一会儿就入夜
  let wind = []
  const r = rand(20261)
  for (let i = 0; i < 5; i++) r()
  const stars = Array.from({ length: 70 }, () => [r(), r() * 0.55, 0.5 + r() * 1.3, r() * 6])
  const clouds = Array.from({ length: 5 }, () => [r(), 0.1 + r() * 0.28, 0.6 + r() * 0.9, 0.003 + r() * 0.005])
  const trees = Array.from({ length: 46 }, (_, i) => [(i + r() * 0.8) / 46, 0.5 + r() * 0.8, r()])
  const lamps = Array.from({ length: 14 }, () => ({ x: r(), y: r() * 1.1, v: 0.012 + r() * 0.02, s: 0.5 + r() * 0.8, p: r() * 6, vx: 0 }))

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    W = host.clientWidth || window.innerWidth
    H = host.clientHeight || window.innerHeight
    canvas.width = Math.round(W * dpr)
    canvas.height = Math.round(H * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    draw()
  }

  // 一条由几个正弦叠出来的山脊
  function ridge(base, amp, freq, shift, color) {
    ctx.beginPath()
    ctx.moveTo(0, H)
    for (let x = 0; x <= W + 8; x += 8) {
      const u = (x / Math.max(W, 420)) * freq + shift
      ctx.lineTo(x, base - amp * (0.55 * Math.sin(u) + 0.3 * Math.sin(u * 2.3 + 1) + 0.15 * Math.sin(u * 5.1)))
    }
    ctx.lineTo(W, H)
    ctx.closePath()
    ctx.fillStyle = color
    ctx.fill()
  }

  function dot(x, y, rr) {
    ctx.beginPath()
    ctx.arc(x, y, rr, 0, TAU)
    ctx.fill()
  }

  function draw() {
    const f = (t / PHASE_MS) % PHASES.length
    const i = Math.floor(f)
    const e = f - i
    const k = e < 0.5 ? 0 : (e - 0.5) * 2
    const A = TABLE[i], B = TABLE[(i + 1) % PHASES.length]
    const c = (n) => mix(A[n], B[n], k)
    const starA = A[7] + (B[7] - A[7]) * k
    const sec = t / 1000

    const g = ctx.createLinearGradient(0, 0, 0, H * 0.8)
    g.addColorStop(0, css(c(0)))
    g.addColorStop(1, css(c(1)))
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, H)

    if (starA > 0.02) {
      stars.forEach(([x, y, s, p]) => {
        ctx.fillStyle = `rgba(255,255,255,${(starA * (0.5 + 0.4 * Math.sin(sec * 1.6 + p))).toFixed(3)})`
        dot(x * W, y * H, s)
      })
    }
    // 日 / 月：沿弧线走，循环末尾落到画面外再从另一侧升起
    const u = f / PHASES.length
    const ox = W * (-0.2 + 1.4 * u)
    const oy = H * (0.36 - 0.2 * Math.sin(u * Math.PI))
    const og = ctx.createRadialGradient(ox, oy, 0, ox, oy, 110)
    og.addColorStop(0, css(c(6), 0.55))
    og.addColorStop(1, css(c(6), 0))
    ctx.fillStyle = og
    ctx.fillRect(ox - 110, oy - 110, 220, 220)
    ctx.fillStyle = css(c(6))
    dot(ox, oy, 22)

    ctx.fillStyle = css(c(6), 0.14)
    clouds.forEach(([x, y, s, v]) => {
      const cx = (((x + sec * v) % 1.4) - 0.2) * W
      ctx.beginPath()
      ;[[0, 0, 34], [30, 6, 26], [-30, 8, 24], [58, 12, 16], [-56, 13, 15]].forEach(([dx, dy, rr]) => {
        ctx.moveTo(cx + dx * s + rr * s, y * H + dy * s)
        ctx.arc(cx + dx * s, y * H + dy * s, rr * s, 0, TAU)
      })
      ctx.fill()
    })

    ridge(H * 0.62, H * 0.07, 7, 0.4, css(c(2)))
    ridge(H * 0.7, H * 0.06, 5.2, 2.1, css(c(3)))

    // 风车
    const mx = W * 0.82, my = H * 0.66, ms = Math.min(W, H) / 420
    ctx.fillStyle = css(c(4))
    ctx.beginPath()
    ctx.moveTo(mx - 14 * ms, H * 0.8)
    ctx.lineTo(mx - 8 * ms, my)
    ctx.lineTo(mx + 8 * ms, my)
    ctx.lineTo(mx + 14 * ms, H * 0.8)
    ctx.fill()
    ctx.save()
    ctx.translate(mx, my)
    ctx.rotate(sec * 0.5)
    for (let n = 0; n < 4; n++) {
      ctx.rotate(Math.PI / 2)
      ctx.fillRect(-2 * ms, 0, 3 * ms, 48 * ms)
      ctx.fillRect(1 * ms, 12 * ms, 11 * ms, 34 * ms)
    }
    ctx.restore()

    // 树线
    ctx.fillStyle = css(c(4))
    trees.forEach(([x, s, p]) => {
      const bx = x * W, by = H * 0.79 + Math.sin(x * 9) * 8
      const h = 46 * s, w = 15 * s, sway = Math.sin(sec * 0.9 + p * 6) * 2
      ctx.beginPath()
      if (p < 0.6) {
        ctx.moveTo(bx - w, by)
        ctx.quadraticCurveTo(bx - w * 0.2, by - h * 0.4, bx + sway, by - h)
        ctx.quadraticCurveTo(bx + w * 0.2, by - h * 0.4, bx + w, by)
      } else {
        ctx.arc(bx + sway * 0.5, by - h * 0.5, w * 1.1, 0, TAU)
        ctx.rect(bx - 2, by - h * 0.5, 4, h * 0.55)
      }
      ctx.fill()
    })
    ctx.fillRect(0, H * 0.79 - 12, W, H)
    ridge(H * 0.88, H * 0.03, 4, 0.5, css(c(5)))

    // 小灯笼
    lamps.forEach((l) => {
      const x = l.x * W + Math.sin(sec * 0.7 + l.p) * 10, y = l.y * H, s = 9 * l.s
      const lg = ctx.createRadialGradient(x, y, 0, x, y, s * 4)
      lg.addColorStop(0, 'rgba(255,196,110,0.5)')
      lg.addColorStop(1, 'rgba(255,170,90,0)')
      ctx.fillStyle = lg
      ctx.fillRect(x - s * 4, y - s * 4, s * 8, s * 8)
      ctx.fillStyle = '#ffd28a'
      ctx.beginPath()
      ctx.moveTo(x - s * 0.7, y - s)
      ctx.lineTo(x + s * 0.7, y - s)
      ctx.lineTo(x + s * 0.95, y + s * 0.6)
      ctx.lineTo(x + s * 0.5, y + s)
      ctx.lineTo(x - s * 0.5, y + s)
      ctx.lineTo(x - s * 0.95, y + s * 0.6)
      ctx.fill()
      ctx.fillStyle = 'rgba(224,104,60,0.55)'
      ctx.fillRect(x - s * 0.5, y + s * 0.45, s, s * 0.5)
    })

    wind.forEach((w) => {
      ctx.strokeStyle = `rgba(255,236,190,${(0.6 * (1 - w.a)).toFixed(3)})`
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(w.x, w.y, 10 + w.a * 70, 0, TAU)
      ctx.stroke()
    })
  }

  function step(now) {
    raf = requestAnimationFrame(step)
    if (last && now - last < 32) return // 约 30 帧，省电
    const dt = last ? Math.min(now - last, 100) : 33
    last = now
    t += dt
    lamps.forEach((l) => {
      l.y -= (l.v * dt) / 1000
      l.x += (l.vx * dt) / 1000
      l.vx *= 0.97
      if (l.y < -0.08) { l.y = 1.08; l.x = Math.random(); l.vx = 0 }
      if (l.x < -0.1) l.x = 1.1
      if (l.x > 1.1) l.x = -0.1
    })
    wind.forEach((w) => { w.a += dt / 600 })
    wind = wind.filter((w) => w.a < 1)
    draw()
  }

  function poke(ev) {
    if (!raf) return
    const p = (ev.touches && ev.touches[0]) || ev
    const box = canvas.getBoundingClientRect()
    const px = p.clientX - box.left, py = p.clientY - box.top
    wind.push({ x: px, y: py, a: 0 })
    lamps.forEach((l) => {
      const dx = l.x * W - px
      const d = Math.hypot(dx, l.y * H - py)
      if (d < 140) l.vx += (dx < 0 ? -1 : 1) * 0.35 * (1 - d / 140)
    })
  }

  const play = () => { if (!raf && !still) { last = 0; raf = requestAnimationFrame(step) } }
  const pause = () => { cancelAnimationFrame(raf); raf = 0 }
  window.addEventListener('resize', resize)
  document.addEventListener('touchstart', poke, { passive: true })
  document.addEventListener('mousedown', poke)
  resize()
  play()
  return {
    play,
    pause,
    stop() {
      pause()
      window.removeEventListener('resize', resize)
      document.removeEventListener('touchstart', poke)
      document.removeEventListener('mousedown', poke)
      canvas.remove()
    },
  }
}
