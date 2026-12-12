// 成绩单卡片绘制。使用旧版 canvas 接口（createCanvasContext），
// 小红书 / 抖音 / 微信 / H5 都支持，兼容性最好。
// 尺寸 3:4，导出 1080x1440，正好是小红书笔记推荐的竖图比例。
import { formatTime } from './quiz.js'
import { personaOf } from './persona.js'
import { SETS } from '../data/questions.js'
import { gameOf } from '../data/games.js'
import { BRAND } from '../brand/index.js'

export const CARD_W = 360
export const CARD_H = 480
export const CARD_SCALE = 3

// ---------- 主题 ----------
export const THEMES = {
  parchment: {
    name: '冒险手札',
    bg: '#efe3c4',
    panel: '#e3d1a6',
    line: '#7a5a34',
    accent: '#a3392b',
    text: '#3b2a17',
    dim: 'rgba(59,42,23,0.6)',
    ok: '#4f7a3a',
    ng: '#b2442f',
    dotText: '#f5ecd4',
    decorate: decorateParchment,
  },
  sheikah: {
    name: '希卡之石',
    bg: '#0d1822',
    panel: 'rgba(63,208,224,0.07)',
    line: '#3fd0e0',
    accent: '#3fd0e0',
    text: '#e6f7fa',
    dim: 'rgba(230,247,250,0.55)',
    ok: '#3fd0e0',
    ng: '#f08a3c',
    dotText: '#0d1822',
    glow: true,
    decorate: decorateSheikah,
  },
  forest: {
    name: '森之金',
    bg: '#10261f',
    panel: '#183a2f',
    line: '#d9b45a',
    accent: '#d9b45a',
    text: '#f3ead2',
    dim: 'rgba(243,234,210,0.55)',
    ok: '#6fcf8f',
    ng: '#e0675a',
    dotText: '#10261f',
    decorate: decorateForest,
  },
}
export const DEFAULT_THEME = 'parchment'

// ---------- 绘图小工具 ----------
function text(ctx, str, x, y, size, color, { bold = false, align = 'center', baseline = 'middle' } = {}) {
  ctx.setFillStyle(color)
  ctx.setTextAlign(align)
  ctx.setTextBaseline(baseline)
  ctx.font = `${bold ? 'bold ' : ''}${size}px sans-serif`
  ctx.setFontSize(size)
  ctx.fillText(str, x, y)
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

function line(ctx, x1, y1, x2, y2, color, w = 1) {
  ctx.setStrokeStyle(color)
  ctx.setLineWidth(w)
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.lineTo(x2, y2)
  ctx.stroke()
}

function diamond(ctx, x, y, r, color) {
  ctx.beginPath()
  ctx.moveTo(x, y - r)
  ctx.lineTo(x + r, y)
  ctx.lineTo(x, y + r)
  ctx.lineTo(x - r, y)
  ctx.closePath()
  ctx.setFillStyle(color)
  ctx.fill()
}

// 固定种子的伪随机，保证每次画出的纹理一样
function seeded(seed) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) / 2147483647)
}

// ---------- 各主题的背景装饰 ----------
function decorateParchment(ctx, t, W, H) {
  // 纸张斑点
  const r = seeded(7)
  for (let i = 0; i < 260; i++) {
    ctx.setFillStyle(`rgba(122,90,52,${0.03 + r() * 0.07})`)
    ctx.beginPath()
    ctx.arc(r() * W, r() * H, 0.4 + r() * 1.6, 0, Math.PI * 2)
    ctx.fill()
  }
  // 四边加深
  ctx.setStrokeStyle('rgba(122,90,52,0.10)')
  for (let i = 0; i < 6; i++) {
    ctx.setLineWidth(6)
    ctx.strokeRect(i * 3, i * 3, W - i * 6, H - i * 6)
  }
  // 双线框 + 角花
  ctx.setStrokeStyle(t.line)
  ctx.setLineWidth(1.4)
  ctx.strokeRect(16, 16, W - 32, H - 32)
  ctx.setLineWidth(0.6)
  ctx.strokeRect(21, 21, W - 42, H - 42)
  ;[[16, 16], [W - 16, 16], [16, H - 16], [W - 16, H - 16]].forEach(([x, y]) => {
    diamond(ctx, x, y, 6, t.bg)
    diamond(ctx, x, y, 4.5, t.line)
  })
}

function decorateSheikah(ctx, t, W, H) {
  // 点阵
  ctx.setFillStyle('rgba(63,208,224,0.10)')
  for (let y = 30; y < H - 20; y += 14) {
    for (let x = 30; x < W - 20; x += 14) ctx.fillRect(x, y, 1, 1)
  }
  // 中心光晕
  const g = ctx.createCircularGradient
    ? ctx.createCircularGradient(W / 2, 190, 170)
    : ctx.createRadialGradient(W / 2, 190, 0, W / 2, 190, 170)
  g.addColorStop(0, 'rgba(63,208,224,0.16)')
  g.addColorStop(1, 'rgba(63,208,224,0)')
  ctx.setFillStyle(g)
  ctx.fillRect(0, 0, W, H)
  // 细边框 + 角标
  ctx.setStrokeStyle('rgba(63,208,224,0.35)')
  ctx.setLineWidth(0.8)
  ctx.strokeRect(18, 18, W - 36, H - 36)
  const L = 22
  ;[[18, 18, 1, 1], [W - 18, 18, -1, 1], [18, H - 18, 1, -1], [W - 18, H - 18, -1, -1]].forEach(([x, y, dx, dy]) => {
    line(ctx, x, y, x + L * dx, y, t.line, 2.4)
    line(ctx, x, y, x, y + L * dy, t.line, 2.4)
  })
  // 顶部扫描线
  line(ctx, 60, 120, W - 60, 120, 'rgba(63,208,224,0.25)', 0.6)
}

function decorateForest(ctx, t, W, H) {
  ctx.setStrokeStyle(t.line)
  ctx.setLineWidth(1.5)
  roundRect(ctx, 14, 14, W - 28, H - 28, 10)
  ctx.stroke()
  ctx.setLineWidth(0.5)
  roundRect(ctx, 19, 19, W - 38, H - 38, 7)
  ctx.stroke()
}

// ---------- 主绘制 ----------
export function drawCard(ctx, result, themeKey = DEFAULT_THEME, opts = {}) {
  const t = THEMES[themeKey] || THEMES[DEFAULT_THEME]
  const W = CARD_W, H = CARD_H, cx = W / 2
  const p = personaOf(result)
  const g = typeof result.mode === 'string' && result.mode.indexOf('game:') === 0 && gameOf(result.mode.slice(5))
  const modeName = result.mode === 'mix' ? '今日混合' : g ? `挑战《${g.zh}》` : (SETS[result.mode] && SETS[result.mode].name) || ''

  ctx.setFillStyle(t.bg)
  ctx.fillRect(0, 0, W, H)
  t.decorate(ctx, t, W, H)

  // 标题区
  text(ctx, `—  ${BRAND.name}  —`, cx, 52, 12, t.accent)
  text(ctx, '今日成绩单', cx, 82, 26, t.text, { bold: true })
  text(ctx, `${result.date} · ${modeName}`, cx, 108, 11, t.dim)

  // 面板：左边角色头像，右边分数
  ctx.setFillStyle(t.panel)
  roundRect(ctx, 44, 130, W - 88, 136, 14)
  ctx.fill()
  ctx.setStrokeStyle(t.line)
  ctx.setLineWidth(0.8)
  roundRect(ctx, 44, 130, W - 88, 136, 14)
  ctx.stroke()

  const ax = 112, ay = 192, ar = 44
  if (p.image) {
    ctx.drawImage(p.image, ax - 54, ay - 56, 108, 108)
  } else {
    drawBadge(ctx, p, ax, ay, ar)
  }
  text(ctx, p.who, ax, 250, 11, t.dim)

  const sx = 236
  if (t.glow) ctx.setShadow(0, 0, 12, 'rgba(63,208,224,0.8)')
  text(ctx, String(result.correct), sx + 4, 214, 68, t.accent, { bold: true, align: 'right', baseline: 'alphabetic' })
  if (t.glow) ctx.setShadow(0, 0, 0, 'rgba(0,0,0,0)')
  text(ctx, `/ ${result.total}`, sx + 10, 214, 20, t.dim, { align: 'left', baseline: 'alphabetic' })
  text(ctx, '答对题数', sx + 8, 240, 11, t.dim)

  // 角色评价
  text(ctx, `「${p.title}」`, cx, 298, 22, t.accent, { bold: true })
  text(ctx, p.line, cx, 324, 12, t.text)

  // 每题对错：小爱心
  const n = result.marks.length
  const gap = 27
  const startX = cx - ((n - 1) * gap) / 2
  result.marks.forEach((ok, i) => {
    heart(ctx, startX + i * gap, 360, 9.5, ok ? t.ok : null, t.ng)
  })

  const rate = result.total ? Math.round((result.correct / result.total) * 100) : 0
  text(ctx, `正确率 ${rate}%   ·   用时 ${formatTime(result.ms)}`, cx, 392, 12, t.dim)

  // 底部
  line(ctx, 64, 414, W - 64, 414, t.line, 0.5)
  diamond(ctx, cx, 414, 3.5, t.accent)
  text(ctx, opts.footer || BRAND.cardFooter, cx, 432, 12, t.accent)
  text(ctx, BRAND.cardDisclaimer, cx, 450, 9, t.dim)
}

// 没有形象图时的文字徽章：彩色圆 + 白边 + 一个字 + 两颗小星
function drawBadge(ctx, p, x, y, r) {
  ctx.beginPath()
  ctx.arc(x, y, r + 3, 0, Math.PI * 2)
  ctx.setFillStyle('#ffffff')
  ctx.fill()
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.setFillStyle(p.color)
  ctx.fill()
  ctx.beginPath()
  ctx.arc(x - r * 0.35, y - r * 0.4, r * 0.22, 0, Math.PI * 2)
  ctx.setFillStyle('rgba(255,255,255,0.25)')
  ctx.fill()
  text(ctx, p.glyph, x, y + 2, 34, '#ffffff', { bold: true })
  star(ctx, x + r - 2, y - r + 6, 6, '#ffe08a')
  star(ctx, x - r + 4, y + r - 8, 4, '#ffe08a')
}

function star(ctx, x, y, r, color) {
  ctx.beginPath()
  ctx.moveTo(x, y - r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.quadraticCurveTo(x, y, x, y + r)
  ctx.quadraticCurveTo(x, y, x - r, y)
  ctx.quadraticCurveTo(x, y, x, y - r)
  ctx.closePath()
  ctx.setFillStyle(color)
  ctx.fill()
}

// 爱心：fill 为空时画空心（答错）
function heart(ctx, x, y, s, fill, strokeColor) {
  ctx.beginPath()
  ctx.moveTo(x, y + s * 0.9)
  ctx.bezierCurveTo(x - s * 1.4, y, x - s * 1.0, y - s * 1.1, x, y - s * 0.4)
  ctx.bezierCurveTo(x + s * 1.0, y - s * 1.1, x + s * 1.4, y, x, y + s * 0.9)
  ctx.closePath()
  if (fill) {
    ctx.setFillStyle(fill)
    ctx.fill()
  } else {
    ctx.setStrokeStyle(strokeColor)
    ctx.setLineWidth(1.5)
    ctx.stroke()
  }
}
