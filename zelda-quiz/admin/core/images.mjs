// 图片处理：识别格式、读 PNG 尺寸、检查 SVG 安全性、调用 Python 做缩放 / 抠图
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { ROOT, AdminError } from './files.mjs'
import { loadConfig } from './config.mjs'

// 各类图片的规格
export const IMAGE_SPECS = {
  cast: { size: 256, maxKiB: 60, label: '作品角色头像' },
  chars: { size: 512, maxKiB: 160, label: '评价角色形象' },
}
export const ICON_MAX_KIB = 20
export const MODES = ['auto', 'keep', 'fit', 'pad', 'cutout']

export function sniff(buf) {
  if (buf.length >= 8 && buf.readUInt32BE(0) === 0x89504e47) return 'png'
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpeg'
  if (buf.length >= 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'webp'
  if (buf.length >= 6 && buf.toString('ascii', 0, 3) === 'GIF') return 'gif'
  const head = buf.toString('utf8', 0, Math.min(buf.length, 512)).trimStart()
  if (head.startsWith('<svg') || (head.startsWith('<?xml') && head.includes('<svg'))) return 'svg'
  return 'unknown'
}

// 读 PNG 头：宽、高、是否带透明通道
export function pngInfo(buf) {
  if (sniff(buf) !== 'png') return null
  const width = buf.readUInt32BE(16)
  const height = buf.readUInt32BE(20)
  const colorType = buf[25]
  let alpha = colorType === 4 || colorType === 6
  let off = 8
  while (!alpha && off + 8 <= buf.length) {
    const len = buf.readUInt32BE(off)
    const type = buf.toString('ascii', off + 4, off + 8)
    if (type === 'tRNS') alpha = true
    if (type === 'IDAT' || type === 'IEND') break
    off += 12 + len
  }
  return { width, height, alpha, bytes: buf.length }
}

// ---------- Python ----------
let pyCache
export function findPython({ refresh = false } = {}) {
  if (pyCache && !refresh) return pyCache
  const cfg = loadConfig()
  const candidates = [process.env.ZQ_PYTHON, cfg.python, 'E:/ComfyUI-installed/local/ComfyUI/.venv/Scripts/python.exe', 'python', 'python3', 'py'].filter(Boolean)
  for (const exe of candidates) {
    if (/[\\/]/.test(exe) && !fs.existsSync(exe)) continue
    const r = spawnSync(exe, ['-I', '-c', 'import PIL\ntry:\n import numpy, scipy; print("cutout")\nexcept Exception:\n print("pil")'], { encoding: 'utf8', timeout: 20000, windowsHide: true })
    if (r.status === 0) {
      const out = r.stdout.trim()
      pyCache = { available: true, exe, cutout: out === 'cutout' }
      return pyCache
    }
  }
  pyCache = { available: false, exe: null, cutout: false }
  return pyCache
}

function runFit(buf, size, mode) {
  const py = findPython()
  if (!py.available) {
    throw new AdminError('需要 Python（含 Pillow）来处理这张图片，但没有找到。', {
      code: 'python_missing',
      errors: ['可以把已经处理好的正方形透明 PNG 直接上传（模式选 keep），或者设置环境变量 ZQ_PYTHON / admin/config.json 里的 python 指向带 Pillow 的 Python。'],
    })
  }
  if (mode === 'cutout' && !py.cutout) {
    throw new AdminError('白底抠图（cutout）还需要 numpy 和 scipy，当前 Python 没有安装。', { code: 'python_missing' })
  }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'zq-admin-'))
  try {
    const src = path.join(dir, 'in')
    const dst = path.join(dir, 'out.png')
    fs.writeFileSync(src, buf)
    const r = spawnSync(py.exe, ['-I', path.join(ROOT, 'admin', 'py', 'fit.py'), src, dst, String(size), mode], { encoding: 'utf8', timeout: 120000, windowsHide: true })
    if (r.status !== 0) throw new AdminError(`图片处理失败：${(r.stderr || r.stdout || '').trim().split('\n').pop()}`, { code: 'image_failed' })
    return fs.readFileSync(dst)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

// 把上传的图片处理成规定尺寸的 PNG。
//   auto   已经符合规格就原样使用；否则透明图走 fit、不透明图走 cutout（白底抠图）
//   keep   原样使用，不符合规格就报错（不需要 Python）
//   fit / pad / cutout  见 admin/py/fit.py
export function prepareImage(buf, kind, mode = 'auto') {
  const spec = IMAGE_SPECS[kind]
  if (!spec) throw new AdminError(`未知的图片类别 ${kind}`)
  if (!MODES.includes(mode)) throw new AdminError(`未知的处理模式 ${mode}，可选：${MODES.join(' / ')}`)
  const type = sniff(buf)
  if (!['png', 'jpeg', 'webp', 'gif'].includes(type)) throw new AdminError(`不支持的图片格式（${type}），请上传 PNG / JPG / WebP`, { code: 'bad_image' })
  const info = pngInfo(buf)
  const fits = info && info.width === spec.size && info.height === spec.size && info.alpha
  const warnings = []
  let out
  let used = mode
  if (mode === 'keep') {
    if (!info) throw new AdminError(`keep 模式只接受 PNG（当前是 ${type}）`, { code: 'bad_image' })
    if (info.width !== spec.size || info.height !== spec.size) throw new AdminError(`${spec.label}必须是 ${spec.size}×${spec.size}，这张是 ${info.width}×${info.height}。换用 fit 模式可以自动缩放。`, { code: 'bad_image' })
    if (!info.alpha) warnings.push('这张 PNG 没有透明通道，背景会显示成色块')
    out = buf
  } else if (mode === 'auto' && fits) {
    out = buf
    used = 'keep'
  } else {
    if (mode === 'auto') used = info && info.alpha ? 'fit' : 'cutout'
    out = runFit(buf, spec.size, used)
  }
  const kib = out.length / 1024
  if (kib > spec.maxKiB) warnings.push(`处理后 ${kib.toFixed(1)} KiB，超过建议的 ${spec.maxKiB} KiB，会让离线包变大`)
  return { data: out, mode: used, info: pngInfo(out), warnings }
}

// SVG 图标：只接受静态图形，拒绝脚本、事件属性、外部引用
export function checkSvg(text) {
  const errors = []
  if (sniff(Buffer.from(text)) !== 'svg') errors.push('不是 SVG 文件（应以 <svg 开头）')
  if (/<script/i.test(text)) errors.push('SVG 里不能有 <script>')
  if (/<foreignObject/i.test(text)) errors.push('SVG 里不能有 <foreignObject>')
  if (/\son[a-z]+\s*=/i.test(text)) errors.push('SVG 里不能有 onclick 之类的事件属性')
  if (/(href|src)\s*=\s*["']\s*(https?:|\/\/|javascript:)/i.test(text)) errors.push('SVG 不能引用外部资源（离线包里无法联网）')
  if (/url\(\s*["']?\s*(https?:|\/\/)/i.test(text)) errors.push('SVG 样式里不能引用外部资源')
  if (Buffer.byteLength(text) > ICON_MAX_KIB * 1024) errors.push(`SVG 超过 ${ICON_MAX_KIB} KiB，请先压缩（例如用 SVGO）`)
  if (!/viewBox\s*=/.test(text)) errors.push('SVG 缺少 viewBox，缩放时会变形')
  return errors
}
