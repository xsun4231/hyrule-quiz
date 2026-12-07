// 抖音版原创矢量图：全部在代码里画，内联成 data URI（不多占文件，画进成绩单画布也不会跨源）。
const uri = (svg) => 'data:image/svg+xml;utf8,' + encodeURIComponent(svg).replace(/[()']/g, (c) => '%' + c.charCodeAt(0).toString(16))
const wrap = (box, body) => uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${box} ${box}" width="${box}" height="${box}">${body}</svg>`)

function starPath(cx, cy, R, r, n) {
  let d = ''
  for (let i = 0; i < n * 2; i++) {
    const a = (Math.PI * i) / n - Math.PI / 2
    const k = i % 2 ? r : R
    d += (i ? 'L' : 'M') + (cx + Math.cos(a) * k).toFixed(1) + ' ' + (cy + Math.sin(a) * k).toFixed(1)
  }
  return d + 'Z'
}

// 罗盘刻度
function ticks() {
  let s = ''
  for (let i = 0; i < 32; i++) s += `<rect x="119" y="26" width="2" height="${i % 4 ? 7 : 12}" fill="#f2d27a" opacity="${i % 4 ? 0.5 : 0.95}" transform="rotate(${i * 11.25} 120 120)"/>`
  return s
}

export const ART = {
  coin: wrap(24, `<circle cx="12" cy="12" r="10" fill="#f2b93c" stroke="#7a5010" stroke-width="1.4"/><circle cx="12" cy="12" r="7.6" fill="#ffd769"/><path d="${starPath(12, 12.3, 5.6, 2.5, 5)}" fill="#fff6d6" stroke="#b9801f" stroke-width=".7" stroke-linejoin="round"/>`),
  lantern: wrap(32, '<defs><radialGradient id="g"><stop offset="0" stop-color="#ffe7a0"/><stop offset="1" stop-color="#ff9d4d" stop-opacity="0"/></radialGradient></defs><circle cx="16" cy="17" r="14" fill="url(#g)"/><path d="M16 2v5" stroke="#8a5a2c" stroke-width="1.6" stroke-linecap="round"/><rect x="11" y="6" width="10" height="3" rx="1.2" fill="#8a3b2c"/><path d="M10 9h12c4 4 4 11 0 15H10c-4-4-4-11 0-15z" fill="#f08a4b" stroke="#7a2f20" stroke-width="1.2"/><path d="M13.4 9.3c-2 4.4-2 10 0 14.4M18.6 9.3c2 4.4 2 10 0 14.4" stroke="#ffd08a" stroke-width="1" fill="none"/><rect x="11" y="24" width="10" height="2.6" rx="1.2" fill="#8a3b2c"/><path d="M16 26.6V31" stroke="#e2574c" stroke-width="1.6" stroke-linecap="round"/>'),
  compass: wrap(240, `<defs><radialGradient id="f" cx=".5" cy=".42"><stop offset="0" stop-color="#2d5a6b"/><stop offset="1" stop-color="#112a38"/></radialGradient><linearGradient id="r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe9a8"/><stop offset=".5" stop-color="#d9a544"/><stop offset="1" stop-color="#8a5d1e"/></linearGradient></defs><circle cx="120" cy="120" r="112" fill="url(#r)" stroke="#4a3010" stroke-width="3"/><circle cx="120" cy="120" r="98" fill="url(#f)" stroke="#4a3010" stroke-width="2"/>${ticks()}<circle cx="120" cy="120" r="66" fill="none" stroke="#f2d27a" stroke-width="1.4" opacity=".55"/><path d="${starPath(120, 120, 60, 22, 8)}" fill="#f2d27a" opacity=".22"/><path d="M120 46L134 120H106Z" fill="#f0654f" stroke="#5a1f17" stroke-width="2" stroke-linejoin="round"/><path d="M120 194L134 120H106Z" fill="#f3ead2" stroke="#5a4a2c" stroke-width="2" stroke-linejoin="round"/><path d="M120 46L120 120H106Z" fill="#fff" opacity=".28"/><circle cx="120" cy="120" r="13" fill="url(#r)" stroke="#4a3010" stroke-width="2"/><circle cx="116" cy="116" r="4" fill="#fff" opacity=".7"/>`),
}

// ---------- 12 位动物旅人 ----------
const EARS = {
  round: (c, i) => `<circle cx="50" cy="62" r="22" fill="${c}"/><circle cx="50" cy="62" r="12" fill="${i}"/><circle cx="150" cy="62" r="22" fill="${c}"/><circle cx="150" cy="62" r="12" fill="${i}"/>`,
  point: (c, i) => `<path d="M40 92L46 26L92 60Z" fill="${c}"/><path d="M50 76L53 44L76 60Z" fill="${i}"/><path d="M160 92L154 26L108 60Z" fill="${c}"/><path d="M150 76L147 44L124 60Z" fill="${i}"/>`,
  long: (c, i) => `<ellipse cx="72" cy="42" rx="16" ry="40" fill="${c}" transform="rotate(-10 72 42)"/><ellipse cx="72" cy="44" rx="8" ry="28" fill="${i}" transform="rotate(-10 72 44)"/><ellipse cx="128" cy="42" rx="16" ry="40" fill="${c}" transform="rotate(10 128 42)"/><ellipse cx="128" cy="44" rx="8" ry="28" fill="${i}" transform="rotate(10 128 44)"/>`,
  side: (c, i) => `<ellipse cx="36" cy="88" rx="26" ry="13" fill="${c}" transform="rotate(18 36 88)"/><ellipse cx="38" cy="89" rx="15" ry="6" fill="${i}" transform="rotate(18 38 89)"/><ellipse cx="164" cy="88" rx="26" ry="13" fill="${c}" transform="rotate(-18 164 88)"/><ellipse cx="162" cy="89" rx="15" ry="6" fill="${i}" transform="rotate(-18 162 89)"/>`,
  tuft: (c) => `<path d="M46 70L40 30L84 54Z" fill="${c}"/><path d="M154 70L160 30L116 54Z" fill="${c}"/>`,
}
const EYES = {
  open: '<ellipse cx="74" cy="108" rx="10" ry="12" fill="#2a1c14"/><ellipse cx="126" cy="108" rx="10" ry="12" fill="#2a1c14"/><circle cx="78" cy="103" r="4" fill="#fff"/><circle cx="130" cy="103" r="4" fill="#fff"/>',
  happy: '<path d="M62 112Q74 96 86 112M114 112Q126 96 138 112" stroke="#2a1c14" stroke-width="6" fill="none" stroke-linecap="round"/>',
  sleepy: '<path d="M62 106Q74 116 86 106M114 106Q126 116 138 106" stroke="#2a1c14" stroke-width="6" fill="none" stroke-linecap="round"/>',
  fierce: '<ellipse cx="74" cy="110" rx="9" ry="10" fill="#2a1c14"/><ellipse cx="126" cy="110" rx="9" ry="10" fill="#2a1c14"/><circle cx="77" cy="106" r="3" fill="#fff"/><circle cx="129" cy="106" r="3" fill="#fff"/><path d="M58 92L88 100M142 92L112 100" stroke="#2a1c14" stroke-width="6" stroke-linecap="round"/>',
  big: '<circle cx="72" cy="104" r="24" fill="#fff"/><circle cx="128" cy="104" r="24" fill="#fff"/><circle cx="74" cy="105" r="12" fill="#2a1c14"/><circle cx="126" cy="105" r="12" fill="#2a1c14"/><circle cx="79" cy="100" r="4.5" fill="#fff"/><circle cx="131" cy="100" r="4.5" fill="#fff"/>',
}
const NOSE = '<ellipse cx="100" cy="130" rx="9" ry="6.5" fill="#3a2418"/>'
const MOUTH = '<path d="M100 136v5M86 143Q93 151 100 142Q107 151 114 143" stroke="#3a2418" stroke-width="4" fill="none" stroke-linecap="round"/>'
const BLUSH = '<ellipse cx="54" cy="130" rx="11" ry="7" fill="#ff8f8f" opacity=".5"/><ellipse cx="146" cy="130" rx="11" ry="7" fill="#ff8f8f" opacity=".5"/>'
const MUZZLE = (c) => `<ellipse cx="100" cy="138" rx="34" ry="25" fill="${c}"/>`
const BEAK = '<path d="M86 120Q100 112 114 120L100 146Z" fill="#f2b13c" stroke="#8a5a14" stroke-width="2.5" stroke-linejoin="round"/>'
const HORNS = '<path d="M62 70C36 56 22 34 30 14C38 34 56 42 82 54Z" fill="#d8c9b8"/><path d="M138 70C164 56 178 34 170 14C162 34 144 42 118 54Z" fill="#d8c9b8"/>'
const ANTLER = '<path d="M74 60C68 44 62 34 66 14M67 36L50 26M126 60C132 44 138 34 134 14M133 36L150 26" stroke="#8a5f38" stroke-width="7" fill="none" stroke-linecap="round"/>'
const SNOUT = '<ellipse cx="100" cy="132" rx="24" ry="17" fill="#f2a08c" stroke="#a85a46" stroke-width="2.5"/><ellipse cx="92" cy="132" rx="4" ry="6" fill="#7a3626"/><ellipse cx="108" cy="132" rx="4" ry="6" fill="#7a3626"/><path d="M88 155Q100 163 112 155" stroke="#5a2418" stroke-width="4" fill="none" stroke-linecap="round"/>'
const GLASSES = '<g fill="none" stroke="#3a2a4a" stroke-width="4.5"><circle cx="74" cy="108" r="19"/><circle cx="126" cy="108" r="19"/><path d="M93 106h14"/></g>'
const MANE = `<path d="${starPath(100, 108, 92, 76, 14)}" fill="#c9782a"/>`
const PATCH = '<ellipse cx="72" cy="108" rx="20" ry="24" fill="#2c2a30" transform="rotate(18 72 108)"/><ellipse cx="128" cy="108" rx="20" ry="24" fill="#2c2a30" transform="rotate(-18 128 108)"/><path d="M64 110Q73 118 82 110M118 110Q127 118 136 110" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>'
const STRIPES = '<path d="M76 54Q66 92 58 146Q78 158 88 122Q94 84 90 51Z" fill="#4a4440"/><path d="M124 54Q134 92 142 146Q122 158 112 122Q106 84 110 51Z" fill="#4a4440"/>'
const CROWN = '<path d="M72 50L78 24L92 40L100 18L108 40L122 24L128 50Z" fill="#ffd769" stroke="#8a5d1e" stroke-width="3" stroke-linejoin="round"/>'
const SEED = '<path d="M100 34C100 20 112 12 124 14C122 28 114 36 100 34Z" fill="#7cc46a" stroke="#2f5e2a" stroke-width="2.5"/><path d="M100 52V32" stroke="#2f5e2a" stroke-width="3"/>'
const SCARF = (c) => `<path d="M46 164Q100 194 154 164L160 182Q100 210 40 182Z" fill="${c}"/>`

const CAST = {
  hero: { fur: '#f0b24c', ear: 'round', inner: '#c9782a', eye: 'open', under: MANE, top: MUZZLE('#fbe0b0') + NOSE + MOUTH + CROWN, bg: '#2f7a4c', scarf: '#d9483b' },
  zelda: { fur: '#b9c4d6', ear: 'tuft', inner: '#fff', eye: 'big', top: BEAK + '<path d="M50 78Q74 64 98 88M150 78Q126 64 102 88" stroke="#8592ab" stroke-width="6" fill="none" stroke-linecap="round"/>', bg: '#3f5fb0', scarf: '#f2d27a' },
  ganon: { fur: '#5a4a58', ear: 'side', inner: '#a0707a', eye: 'fierce', under: HORNS, top: MUZZLE('#b09aa4') + NOSE + MOUTH, bg: '#8a3a4a', scarf: '#2c1c26' },
  korok: { fur: '#f7f3ea', ear: 'round', inner: '#2c2a30', earFur: '#2c2a30', eye: '', top: PATCH + NOSE + MOUTH + SEED, bg: '#c9a227', scarf: '#7cc46a' },
  revali: { fur: '#5f86a8', ear: 'tuft', inner: '#fff', eye: 'fierce', top: '<path d="M52 126Q70 168 100 172Q130 168 148 126Q124 146 100 140Q76 146 52 126Z" fill="#f3ead2"/>' + BEAK, bg: '#8ad0d8', scarf: '#f3ead2' },
  purah: { fur: '#ee8a3e', ear: 'point', inner: '#fbe0c8', eye: 'open', top: '<path d="M36 124Q70 124 100 152Q130 124 164 124Q152 172 100 174Q48 172 36 124Z" fill="#fdf0e0"/>' + NOSE + MOUTH + GLASSES, bg: '#d0628c', scarf: '#fff' },
  awake: { fur: '#9aa3a8', ear: 'point', inner: '#f2b8b8', eye: 'happy', top: MUZZLE('#e6eaec') + '<path d="M100 60v22M84 62l4 18M116 62l-4 18" stroke="#6b757a" stroke-width="6" stroke-linecap="round"/>' + NOSE + MOUTH + '<path d="M30 132L62 136M30 150L62 146M170 132L138 136M170 150L138 146" stroke="#fff" stroke-width="3" stroke-linecap="round"/>', bg: '#5a9a7a', scarf: '#4a78c0' },
  daruk: { fur: '#8a5a36', ear: 'round', inner: '#c9976a', eye: 'fierce', top: MUZZLE('#d9b48a') + NOSE + MOUTH, bg: '#e0a45a', scarf: '#f2d27a' },
  mipha: { fur: '#c98a52', ear: 'side', inner: '#f5cfb0', eye: 'happy', under: ANTLER, top: MUZZLE('#f5dfc4') + NOSE + MOUTH + BLUSH + '<circle cx="82" cy="74" r="4.5" fill="#f5dfc4"/><circle cx="100" cy="68" r="4.5" fill="#f5dfc4"/><circle cx="118" cy="74" r="4.5" fill="#f5dfc4"/>', bg: '#c84b4b', scarf: '#9ad0c0' },
  bokoblin: { fur: '#f2b8a4', ear: 'point', inner: '#e08a78', eye: 'fierce', top: SNOUT, bg: '#c0573a', scarf: '#4a7a3a' },
  paya: { fur: '#f5efe8', ear: 'long', inner: '#f5b8c4', eye: 'sleepy', top: NOSE + MOUTH + BLUSH, bg: '#8a6fb8', scarf: '#f5b8c4' },
  beedle: { fur: '#f3efe6', ear: 'round', inner: '#fff', earFur: '#4a4440', eye: 'open', lightEye: true, mid: STRIPES, top: NOSE + MOUTH, bg: '#d08a2e', scarf: '#3f8f6f' },
}

const cache = {}
export function avatar(id) {
  if (cache[id]) return cache[id]
  const a = CAST[id]
  if (!a) return ''
  const eyes = a.lightEye
    ? '<circle cx="74" cy="108" r="14" fill="#fff"/><circle cx="126" cy="108" r="14" fill="#fff"/>' + EYES.open
    : EYES[a.eye] || ''
  const body =
    '<defs><clipPath id="c"><circle cx="120" cy="120" r="108"/></clipPath></defs>' +
    `<circle cx="120" cy="120" r="116" fill="#fff"/><circle cx="120" cy="120" r="108" fill="${a.bg}"/>` +
    '<g clip-path="url(#c)"><circle cx="84" cy="74" r="62" fill="#fff" opacity=".13"/><g transform="translate(22 28) scale(.98)">' +
    `<ellipse cx="100" cy="206" rx="66" ry="44" fill="${a.earFur || a.fur}"/>` + (a.under || '') +
    EARS[a.ear](a.earFur || a.fur, a.inner) +
    `<ellipse cx="100" cy="112" rx="68" ry="62" fill="${a.fur}"/>` + (a.mid || '') + eyes + a.top + SCARF(a.scarf) +
    '</g></g>'
  cache[id] = wrap(240, body)
  return cache[id]
}
