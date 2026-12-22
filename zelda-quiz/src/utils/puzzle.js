// 封面拼图（pages/puzzle）的棋盘逻辑：3×3 的滑块拼图（华容道玩法），8 块碎片 + 1 个空位。
//
// 棋盘是一个长度 9 的数组 cells：cells[位置] = 碎片编号。位置按行排（0 1 2 / 3 4 5 / 6 7 8），
// 碎片编号 = 它拼好时所在的位置；编号 8（右下角那块）是空位，拼好后才补上。
//
// 最佳成绩存在本地 zq_puzzle = { 封面 key: { moves 步数, ms 用时 } }，只是给自己看的记录，不同步云端。

import { getItem, setItem } from './store.js'

export const SIZE = 3
export const BLANK = SIZE * SIZE - 1
const KEY = 'zq_puzzle'

export function solvedCells() {
  return Array.from({ length: SIZE * SIZE }, (_, i) => i)
}

export function isSolved(cells) {
  return cells.every((id, pos) => id === pos)
}

const rowOf = (pos) => Math.floor(pos / SIZE)
const colOf = (pos) => pos % SIZE

// 空位四周的位置
function neighbors(pos) {
  const out = []
  if (rowOf(pos) > 0) out.push(pos - SIZE)
  if (rowOf(pos) < SIZE - 1) out.push(pos + SIZE)
  if (colOf(pos) > 0) out.push(pos - 1)
  if (colOf(pos) < SIZE - 1) out.push(pos + 1)
  return out
}

// 打乱：从拼好的样子出发，让空位随机走很多步（不走回头路）。这样打乱出来的一定拼得回去，
// 随便交换碎片的话有一半的局面是无解的。
export function shuffled(steps = 120, rand = Math.random) {
  const cells = solvedCells()
  let blank = BLANK
  let last = -1
  for (let i = 0; i < steps || isSolved(cells); i++) {
    const options = neighbors(blank).filter((p) => p !== last)
    const next = options[Math.floor(rand() * options.length)]
    cells[blank] = cells[next]
    cells[next] = BLANK
    last = blank
    blank = next
  }
  return cells
}

// 点了 pos 位置的碎片：它和空位在同一行或同一列时，把中间的碎片一起朝空位推过去。
// 返回新的棋盘和走了几块；动不了返回 null。
export function slide(cells, pos) {
  const blank = cells.indexOf(BLANK)
  if (pos === blank) return null
  let step = 0
  if (rowOf(pos) === rowOf(blank)) step = pos < blank ? -1 : 1
  else if (colOf(pos) === colOf(blank)) step = pos < blank ? -SIZE : SIZE
  else return null
  const next = cells.slice()
  let moved = 0
  for (let p = blank; p !== pos; p += step) {
    next[p] = next[p + step]
    moved++
  }
  next[pos] = BLANK
  return { cells: next, moved }
}

// 在棋盘上划了一下：dir 是手指的方向（'left' | 'right' | 'up' | 'down'），
// 把空位旁边、顺着这个方向能滑进空位的那一块推过去。
export function swipe(cells, dir) {
  const blank = cells.indexOf(BLANK)
  const r = rowOf(blank)
  const c = colOf(blank)
  let from = -1
  if (dir === 'left' && c < SIZE - 1) from = blank + 1
  else if (dir === 'right' && c > 0) from = blank - 1
  else if (dir === 'up' && r < SIZE - 1) from = blank + SIZE
  else if (dir === 'down' && r > 0) from = blank - SIZE
  return from < 0 ? null : slide(cells, from)
}

// ---------- 最佳成绩 ----------
function loadBest() {
  const v = getItem(KEY)
  return v && typeof v === 'object' ? v : {}
}

export function bestOf(key) {
  const b = loadBest()[key]
  return b && b.moves > 0 ? b : null
}

// 拼完时调用：步数更少（步数一样时用时更短）才算刷新纪录。返回是否刷新。
export function recordBest(key, moves, ms) {
  const all = loadBest()
  const old = all[key]
  if (old && old.moves > 0 && (old.moves < moves || (old.moves === moves && old.ms <= ms))) return false
  all[key] = { moves, ms }
  setItem(KEY, all)
  return true
}
