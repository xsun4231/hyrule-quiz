// 可选配置：admin/config.json（不存在也没关系，全部有默认值）
//
//   {
//     "port": 5190,                 网页版端口
//     "python": "C:/path/python.exe" 带 Pillow 的 Python，用于图片缩放 / 抠图
//   }
import fs from 'node:fs'
import path from 'node:path'
import { ROOT } from './files.mjs'

export const CONFIG_FILE = path.join(ROOT, 'admin', 'config.json')
export const DEFAULTS = { port: 5190, python: '' }

export function loadConfig() {
  try {
    return { ...DEFAULTS, ...JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8')) }
  } catch {
    return { ...DEFAULTS }
  }
}
