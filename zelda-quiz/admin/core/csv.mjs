// 题目的 CSV 导入导出（方便用 Excel / WPS / 飞书表格批量编辑）
//
// 列：id, game, set, q, opt1, opt2, opt3, opt4, answer, vibe, explain
//   answer  正确选项是第几个，从 1 开始（表格里比 0 开始更直观）
//   vibe    例：3=silly 或 2=evil;4=silly（选项序号同样从 1 开始）
//   id      留空则自动编号
// 文件用 UTF-8（带不带 BOM 都可以）。
export const CSV_COLUMNS = ['id', 'game', 'set', 'q', 'opt1', 'opt2', 'opt3', 'opt4', 'answer', 'vibe', 'explain']

export function parseCsv(text) {
  text = text.replace(/^﻿/, '')
  const rows = []
  let row = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++ } else if (c === '"') quoted = false
      else cell += c
    } else if (c === '"') quoted = true
    else if (c === ',') { row.push(cell); cell = '' } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++
      row.push(cell); rows.push(row); row = []; cell = ''
    } else cell += c
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row) }
  const nonEmpty = rows.filter((r) => r.some((x) => x.trim() !== ''))
  if (!nonEmpty.length) return []
  const header = nonEmpty[0].map((h) => h.trim().toLowerCase())
  const missing = ['game', 'set', 'q', 'opt1', 'opt2', 'answer'].filter((h) => !header.includes(h))
  if (missing.length) throw new Error(`CSV 表头缺少列：${missing.join(', ')}（需要的列：${CSV_COLUMNS.join(', ')}）`)
  return nonEmpty.slice(1).map((r, n) => {
    const o = {}
    header.forEach((h, i) => { o[h] = (r[i] || '').trim() })
    return csvRowToQuestion(o, n + 2)
  })
}

function csvRowToQuestion(o, line) {
  const options = ['opt1', 'opt2', 'opt3', 'opt4'].map((k) => o[k]).filter((x) => x)
  const ans = Number(o.answer)
  const q = { game: o.game, set: o.set, q: o.q, options, answer: Number.isInteger(ans) ? ans - 1 : NaN, _line: line }
  if (o.id) q.id = o.id
  // 表里有这一列就以表为准：空单元格表示“没有”，upsert 时会清掉原来的解析 / 风味
  if ('explain' in o) q.explain = o.explain
  if ('vibe' in o) {
    q.vibe = {}
    for (const part of o.vibe.split(/[;；,，\s]+/).filter(Boolean)) {
      const [k, v] = part.split(/[=:：]/)
      q.vibe[Number(k) - 1] = (v || '').trim()
    }
  }
  return q
}

const esc = (s) => {
  s = s === undefined || s === null ? '' : String(s)
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function toCsv(questions) {
  const lines = [CSV_COLUMNS.join(',')]
  for (const q of questions) {
    const vibe = q.vibe ? Object.entries(q.vibe).map(([k, v]) => `${Number(k) + 1}=${v}`).join(';') : ''
    const opts = [0, 1, 2, 3].map((i) => q.options[i] || '')
    lines.push([q.id, q.game, q.set, q.q, ...opts, q.answer + 1, vibe, q.explain || ''].map(esc).join(','))
  }
  return '﻿' + lines.join('\r\n') + '\r\n'
}
