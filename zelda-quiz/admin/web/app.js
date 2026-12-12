// 数据管理 · 网页版前端（无构建步骤，原生 JS）
// 所有写操作都调用 /api，由服务端的 admin/core/ops.mjs 校验并写入源码文件。
;(function () {
  'use strict'

  // ---------- 口令 ----------
  const fromHash = /token=([0-9a-f]{32})/.exec(location.hash)
  if (fromHash) {
    sessionStorage.setItem('zqToken', fromHash[1])
    history.replaceState(null, '', location.pathname + '#overview')
  }
  const TOKEN = sessionStorage.getItem('zqToken') || ''
  // 页面已打开时又粘贴了带口令的网址（只改了 # 后面），重新加载一次
  window.addEventListener('hashchange', () => { if (/token=[0-9a-f]{32}/.test(location.hash)) location.reload() })

  let S = null // 服务端状态（/api/state）
  let view = (location.hash.replace('#', '') || 'overview').split('?')[0]
  const ui = { qFilter: { game: '', set: '', search: '' }, qEdit: null, draft: null, job: null }

  const $ = (sel, root = document) => root.querySelector(sel)
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)]
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
  const main = $('#main')

  // ---------- 接口 ----------
  async function api(method, path, body) {
    const opt = { method, headers: { 'X-Admin-Token': TOKEN } }
    if (body !== undefined) {
      opt.headers['Content-Type'] = 'application/json'
      opt.body = JSON.stringify(method === 'GET' ? body : { rev: S && S.rev, ...body })
    }
    let res
    try {
      res = await fetch(path, opt)
    } catch (e) {
      throw { message: '连不上数据管理服务，请确认终端里的服务还在运行', errors: [] }
    }
    const json = await res.json().catch(() => ({ ok: false, error: { message: `服务返回了无法识别的内容（HTTP ${res.status}）` } }))
    if (!json.ok) throw { status: res.status, ...json.error }
    return json.data
  }

  async function load() {
    S = await api('GET', '/api/state')
    const c = S.check
    const badge = $('#checkBadge')
    badge.className = 'badge ' + (c.errors.length ? 'bad' : 'ok')
    badge.textContent = c.errors.length ? `✘ ${c.errors.length} 个错误` : `✔ 校验通过 · ${c.warnings.length} 条提示`
    $('#revInfo').textContent = `版本 ${S.rev}`
  }

  // 写操作的统一处理：成功 → 提示 + 刷新；失败 → 弹出错误清单
  async function write(method, path, body, okText) {
    try {
      const r = await api(method, path, body)
      if (r.dryRun) return r
      await load()
      toast(`${okText || '已保存'}${r.backup ? `（备份 ${r.backup}）` : ''}`)
      // 延后一拍：让调用方先关掉自己的对话框，提示框不会被立刻关掉
      if (r.warnings && r.warnings.length) setTimeout(() => showWarnings(r.warnings), 0)
      return r
    } catch (e) {
      if (e.code === 'conflict') {
        await load()
        showErrors('数据已经在别处被修改', [e.message])
      } else showErrors(e.message, e.errors || [])
      throw e
    }
  }

  // ---------- 小组件 ----------
  let toastTimer
  function toast(msg, bad) {
    const t = $('#toast')
    t.textContent = msg
    t.className = 'toast' + (bad ? ' bad' : '')
    t.hidden = false
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => { t.hidden = true }, 3500)
  }
  function modal(html, onMount) {
    $('#modalCard').innerHTML = html
    $('#modal').hidden = false
    if (onMount) onMount($('#modalCard'))
  }
  function closeModal() { $('#modal').hidden = true; $('#modalCard').innerHTML = '' }
  $('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal' || e.target.dataset.close !== undefined) closeModal() })
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#modal').hidden) closeModal() })

  function msgList(errors = [], warnings = []) {
    if (!errors.length && !warnings.length) return ''
    return `<ul class="msgs">${errors.map((x) => `<li class="err">✘ ${esc(x)}</li>`).join('')}${warnings.map((x) => `<li class="warn">⚠ ${esc(x)}</li>`).join('')}</ul>`
  }
  function showErrors(title, errors) {
    // 对话框开着时（编辑角色、题组等），把错误显示在对话框顶部，不覆盖用户填的内容
    if (!$('#modal').hidden && $('#modalCard').children.length) {
      let box = $('#modalCard .modal-errors')
      if (!box) { box = document.createElement('div'); box.className = 'modal-errors'; $('#modalCard').prepend(box) }
      box.innerHTML = `<strong style="color:var(--danger)">✘ ${esc(title)}</strong>${msgList(errors)}`
      $('#modalCard').scrollTop = 0
      return
    }
    modal(`<h3>✘ ${esc(title)}</h3>${msgList(errors)}<div class="actions"><button data-close class="primary">知道了</button></div>`)
  }
  function showWarnings(warnings) {
    if (warnings.length > 4) return toast(`已保存，另有 ${warnings.length} 条提示，见「检查与打包」`)
    modal(`<h3>已保存，有几条提示</h3>${msgList([], warnings)}<div class="actions"><button data-close class="primary">好的</button></div>`)
  }
  function confirmBox(title, text, okLabel = '确认', danger = true) {
    return new Promise((resolve) => {
      modal(`<h3>${esc(title)}</h3><p>${text}</p><div class="actions"><button data-close>取消</button><button id="cfOk" class="${danger ? 'danger' : 'primary'}">${esc(okLabel)}</button></div>`, (root) => {
        $('#cfOk', root).onclick = () => { closeModal(); resolve(true) }
        $$('[data-close]', root).forEach((b) => b.addEventListener('click', () => resolve(false)))
      })
    })
  }
  const games = () => [S.seriesInfo, ...S.games]
  const gameName = (id) => { const g = games().find((x) => x.id === id); return g ? (g.id === S.series ? '系列通用' : g.zh) : id }
  function gameOptions(sel, { series = true, empty = '' } = {}) {
    return (empty ? `<option value="">${esc(empty)}</option>` : '') +
      games().filter((g) => series || g.id !== S.series).map((g) => `<option value="${g.id}" ${g.id === sel ? 'selected' : ''}>${esc(g.id === S.series ? '系列通用 (series)' : `${g.zh} (${g.id})`)}</option>`).join('')
  }
  function setOptions(sel, empty) {
    return (empty ? `<option value="">${esc(empty)}</option>` : '') + Object.entries(S.sets).map(([id, s]) => `<option value="${id}" ${id === sel ? 'selected' : ''}>${esc(s.name)} (${id})</option>`).join('')
  }
  function modeOptions() {
    const label = { auto: '自动（推荐）', keep: '原样使用（须已是规定尺寸）', fit: '透明图：裁边缩放', pad: '透明图：整体缩放不裁边', cutout: '白底图：自动抠图' }
    return S.imageModes.map((m) => `<option value="${m}" ${!S.python.available && m !== 'keep' && m !== 'auto' ? 'disabled' : ''}>${label[m]}</option>`).join('')
  }
  const fileToDataURL = (file) => new Promise((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(r.result); r.onerror = reject; r.readAsDataURL(file) })
  const fileToText = (file) => new Promise((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(r.result); r.onerror = reject; r.readAsText(file, 'utf-8') })
  const media = (kind, id, ext = 'png') => `/media/${kind}/${id}.${ext}?v=${S.rev}`

  // ---------- 路由 ----------
  const VIEWS = {}
  function go(v) {
    view = v
    location.hash = v
    render()
  }
  $('#nav').addEventListener('click', (e) => {
    const a = e.target.closest('a[data-view]')
    if (!a) return
    if (a.dataset.view === 'questions') ui.qEdit = null
    go(a.dataset.view)
  })
  function render() {
    $$('#nav a').forEach((a) => a.classList.toggle('active', a.dataset.view === view))
    ;(VIEWS[view] || VIEWS.overview)()
  }

  // ---------- 概览 ----------
  VIEWS.overview = () => {
    const byGame = {}
    for (const q of S.questions) byGame[q.game] = (byGame[q.game] || 0) + 1
    const max = Math.max(...Object.values(byGame), 1)
    const castBy = {}
    for (const c of S.cast) castBy[c.game] = (castBy[c.game] || 0) + 1
    main.innerHTML = `
      <h1>概览</h1>
      <p class="sub">修改会直接写进项目源码（src/data、src/static），每次写入前自动备份。改完到「检查与打包」重新打包，新数据才会进入小工具 zip。</p>
      <div class="stats">
        ${[['题目', S.questions.length, 'questions'], ['题组', Object.keys(S.sets).length, 'sets'], ['作品角色', S.cast.length, 'cast'], ['评价角色', Object.keys(S.personas).length, 'personas'], ['图标', S.files.icons.length, 'icons']]
          .map(([l, n, v]) => `<div class="panel stat card" data-go="${v}"><b>${n}</b><span>${l}</span></div>`).join('')}
      </div>
      <h2>各作品覆盖</h2>
      <div class="panel cover">
        ${games().map((g) => `<div><div class="row"><span class="grow">${esc(gameName(g.id))}</span><span class="muted small">${byGame[g.id] || 0} 题 · ${castBy[g.id] || 0} 角色</span></div><div class="bar"><i style="width:${((byGame[g.id] || 0) / max) * 100}%"></i></div></div>`).join('')}
      </div>
      <h2>校验结果</h2>
      <div class="panel">${S.check.errors.length || S.check.warnings.length ? msgList(S.check.errors, S.check.warnings) : '<p class="muted">没有错误，也没有提示。</p>'}</div>
      <h2>图片处理</h2>
      <div class="panel">${S.python.available
        ? `可用：<code>${esc(S.python.exe)}</code>${S.python.cutout ? '，支持白底自动抠图' : '，<b>不支持</b>白底抠图（缺 numpy / scipy）'}`
        : '不可用：只能上传已经处理成规定尺寸的透明 PNG。配置方法见文档「图片处理」一节。'}</div>`
    $$('[data-go]', main).forEach((el) => { el.onclick = () => go(el.dataset.go) })
  }

  // ---------- 题目 ----------
  VIEWS.questions = () => (ui.qEdit ? renderQuestionEditor() : renderQuestionList())

  function renderQuestionList() {
    const f = ui.qFilter
    const s = f.search.trim().toLowerCase()
    const list = S.questions.filter((q) => (!f.game || q.game === f.game) && (!f.set || q.set === f.set) &&
      (!s || [q.id, q.q, ...q.options, q.explain || ''].some((t) => String(t).toLowerCase().includes(s))))
    main.innerHTML = `
      <h1>题目</h1>
      <p class="sub">共 ${S.questions.length} 道。点一行编辑；题目 id 定下后不能改（玩家成绩记录靠它）。</p>
      <div class="toolbar">
        <select id="fGame">${gameOptions(f.game, { empty: '全部作品' })}</select>
        <select id="fSet">${setOptions(f.set, '全部题组')}</select>
        <input id="fSearch" type="search" placeholder="搜索题干、选项、id" value="${esc(f.search)}" class="grow" />
        <button class="primary" id="newQ">＋ 新建题目</button>
        <button id="importQ">导入…</button>
        <button id="exportJson">导出 JSON</button>
        <button id="exportCsv">导出 CSV</button>
      </div>
      <div class="panel" style="padding:0">
        <table>
          <thead><tr><th style="width:80px">id</th><th>题干</th><th style="width:140px">作品</th><th style="width:120px">题组</th><th style="width:60px">风味</th></tr></thead>
          <tbody>${list.map((q) => `<tr data-id="${q.id}"><td><code>${q.id}</code></td><td>${esc(q.q)}${q.placeholder ? ' <span class="chip gold">占位</span>' : ''}<div class="muted small">✔ ${esc(q.options[q.answer])}</div></td><td>${esc(gameName(q.game))}</td><td>${esc((S.sets[q.set] || {}).name || q.set)}</td><td>${q.vibe && Object.keys(q.vibe).length ? Object.values(q.vibe).map((v) => `<span class="chip ${v === 'evil' ? 'red' : 'gold'}">${v}</span>`).join(' ') : '<span class="chip gold">无</span>'}</td></tr>`).join('') || '<tr><td colspan="5" class="muted">没有符合条件的题目</td></tr>'}</tbody>
        </table>
      </div>
      <p class="muted small">显示 ${list.length} 道</p>`
    $('#fGame').onchange = (e) => { f.game = e.target.value; render() }
    $('#fSet').onchange = (e) => { f.set = e.target.value; render() }
    $('#fSearch').oninput = (e) => { f.search = e.target.value; const pos = e.target.selectionStart; render(); const el = $('#fSearch'); el.focus(); el.setSelectionRange(pos, pos) }
    $('#newQ').onclick = () => { ui.qEdit = 'new'; ui.draft = { id: '', game: f.game || 'oot', set: f.set || 'works', q: '', options: ['', '', '', ''], answer: 0, vibe: {}, explain: '' }; render() }
    $('#importQ').onclick = openImport
    $('#exportJson').onclick = () => download('json')
    $('#exportCsv').onclick = () => download('csv')
    $$('tbody tr[data-id]', main).forEach((tr) => { tr.onclick = () => { const q = S.questions.find((x) => x.id === tr.dataset.id); ui.qEdit = q.id; ui.draft = JSON.parse(JSON.stringify({ vibe: {}, explain: '', ...q })); render() } })
  }

  async function download(format) {
    const f = ui.qFilter
    const qs = new URLSearchParams({ format, ...(f.game ? { game: f.game } : {}), ...(f.set ? { set: f.set } : {}) })
    const res = await fetch(`/api/questions/export?${qs}`, { headers: { 'X-Admin-Token': TOKEN } })
    const blob = await res.blob()
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `questions${f.game ? '-' + f.game : ''}${f.set ? '-' + f.set : ''}.${format}`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  function renderQuestionEditor() {
    const d = ui.draft
    const isNew = ui.qEdit === 'new'
    main.innerHTML = `
      <div class="row"><button class="ghost" id="back">← 返回列表</button></div>
      <h1>${isNew ? '新建题目' : `编辑题目 <code>${esc(d.id)}</code>`}</h1>
      <p class="sub">${isNew ? 'id 留空会按作品自动编号（例如 oot13）。' : '修改后点保存；题目 id 不能修改。'}</p>
      <div class="editor">
        <div class="panel" id="qForm">
          <div class="row">
            <div class="field grow"><label>出自作品 game</label><select data-k="game">${gameOptions(d.game)}</select></div>
            <div class="field grow"><label>题组 set</label><select data-k="set">${setOptions(d.set)}</select></div>
            <div class="field" style="width:130px"><label>id</label><input data-k="id" value="${esc(d.id)}" ${isNew ? 'placeholder="自动"' : 'disabled'} /></div>
          </div>
          <div class="field"><label>题干 <span class="counter" id="qCount"></span></label><textarea data-k="q" rows="2" placeholder="例：林克拔出大师之剑后沉睡了多少年？">${esc(d.q)}</textarea>
            <div class="hint">“本作”会配合答题页上方的作品名显示；60 字以内为宜。</div></div>
          <div class="field"><label>选项（2~4 个；圆点选中的是正确答案；干扰项可以标 evil / silly）</label>
            <div id="opts"></div>
            <button id="addOpt" ${d.options.length >= 4 ? 'disabled' : ''}>＋ 添加选项</button>
            <div class="hint">evil = 反派视角的选项，silly = 明显离谱的搞笑选项。选了一半以上这类选项的玩家会得到「加农本农」评价，建议每题准备一个。答题时选项顺序会被打乱。</div>
          </div>
          <div class="field"><label>答后解析 explain（可选）</label><textarea data-k="explain" rows="2" placeholder="答完后显示的一句补充说明">${esc(d.explain || '')}</textarea></div>
          <div id="qMsgs"></div>
          <div class="row">
            <button class="primary" id="saveQ">保存</button>
            <button id="checkQ">只校验</button>
            <span class="grow"></span>
            ${isNew ? '' : '<button class="danger" id="delQ">删除这道题</button>'}
          </div>
        </div>
        <div><div class="muted small" style="margin-bottom:6px">答题页预览（选项按录入顺序显示）</div><div class="phone" id="preview"></div></div>
      </div>`
    renderOpts()
    renderPreview()
    $('#back').onclick = () => { ui.qEdit = null; render() }
    $$('[data-k]', $('#qForm')).forEach((el) => {
      el.addEventListener('input', () => { d[el.dataset.k] = el.value; renderPreview() })
    })
    $('#addOpt').onclick = () => { d.options.push(''); renderQuestionEditor() }
    $('#saveQ').onclick = () => saveQuestion(false)
    $('#checkQ').onclick = () => saveQuestion(true)
    if (!isNew) $('#delQ').onclick = async () => {
      if (!(await confirmBox('删除题目', `确定删除 <code>${esc(d.id)}</code>「${esc(d.q)}」？可以在「修改记录」里撤销。`, '删除'))) return
      await write('DELETE', `/api/questions/${d.id}`, {}, `已删除 ${d.id}`)
      ui.qEdit = null
      render()
    }
  }

  function renderOpts() {
    const d = ui.draft
    const box = $('#opts')
    box.innerHTML = d.options.map((o, i) => `
      <div class="opt-row ${i === Number(d.answer) ? 'correct' : ''}">
        <input type="radio" name="ans" value="${i}" ${i === Number(d.answer) ? 'checked' : ''} title="设为正确答案" />
        <input type="text" data-i="${i}" value="${esc(o)}" placeholder="选项 ${i + 1}" />
        <select data-v="${i}" ${i === Number(d.answer) ? 'disabled' : ''}>
          <option value="">普通干扰项</option>
          <option value="evil" ${d.vibe[i] === 'evil' ? 'selected' : ''}>evil 反派</option>
          <option value="silly" ${d.vibe[i] === 'silly' ? 'selected' : ''}>silly 离谱</option>
        </select>
        <button class="ghost" data-del="${i}" title="删除这个选项" ${d.options.length <= 2 ? 'disabled' : ''}>✕</button>
      </div>`).join('')
    $$('input[type=radio]', box).forEach((r) => { r.onchange = () => { d.answer = Number(r.value); delete d.vibe[d.answer]; renderOpts(); renderPreview() } })
    $$('input[data-i]', box).forEach((el) => { el.oninput = () => { d.options[el.dataset.i] = el.value; renderPreview() } })
    $$('select[data-v]', box).forEach((el) => { el.onchange = () => { if (el.value) d.vibe[el.dataset.v] = el.value; else delete d.vibe[el.dataset.v]; renderPreview() } })
    $$('button[data-del]', box).forEach((b) => {
      b.onclick = () => {
        const i = Number(b.dataset.del)
        d.options.splice(i, 1)
        const v = {}
        for (const [k, val] of Object.entries(d.vibe)) { const n = Number(k); if (n < i) v[n] = val; else if (n > i) v[n - 1] = val }
        d.vibe = v
        if (d.answer === i) d.answer = 0; else if (d.answer > i) d.answer--
        renderQuestionEditor()
      }
    })
  }

  function renderPreview() {
    const d = ui.draft
    const n = d.q.length
    const c = $('#qCount')
    if (c) { c.textContent = `${n} 字`; c.className = 'counter' + (n > 60 ? ' over' : '') }
    $('#preview').innerHTML = `
      <span class="chip">${esc(d.game === S.series ? '系列常识' : `《${gameName(d.game)}》`)}</span>
      <div class="pq">${esc(d.q) || '<span style="opacity:.4">题干</span>'}</div>
      ${d.options.map((o, i) => `<div class="po ${i === Number(d.answer) ? 'ok' : ''}"><em>${'ABCD'[i]}</em><span>${esc(o) || '<span style="opacity:.4">选项</span>'}</span>${d.vibe[i] ? `<span class="tag">${d.vibe[i]}</span>` : ''}</div>`).join('')}
      ${d.explain ? `<div class="px">💡 ${esc(d.explain)}</div>` : ''}`
  }

  function draftPayload() {
    const d = ui.draft
    const q = { game: d.game, set: d.set, q: d.q, options: d.options, answer: Number(d.answer), vibe: d.vibe, explain: d.explain || '' }
    if (ui.qEdit === 'new' && d.id) q.id = d.id.trim()
    if (ui.qEdit !== 'new' && !d.explain) q.explain = null
    return q
  }

  async function saveQuestion(dryRun) {
    const isNew = ui.qEdit === 'new'
    const path = isNew ? '/api/questions' : `/api/questions/${ui.draft.id}`
    try {
      const r = await write(isNew ? 'POST' : 'PUT', path, { question: draftPayload(), dryRun }, isNew ? '已新增题目' : '已保存')
      if (dryRun) {
        $('#qMsgs').innerHTML = (r.errors.length ? '' : '<ul class="msgs"><li class="warn" style="background:var(--accent-soft);color:var(--accent)">✔ 校验通过，可以保存</li></ul>') + msgList(r.errors, r.warnings.filter((w) => w.includes(r.question.id)))
        return
      }
      ui.qEdit = r.question.id
      ui.draft = JSON.parse(JSON.stringify({ vibe: {}, explain: '', ...r.question }))
      render()
    } catch (e) { /* write() 已经弹出错误 */ }
  }

  function openImport() {
    modal(`
      <h3>导入题目</h3>
      <p class="muted small">支持 JSON（和导出格式相同，answer / vibe 下标从 0 开始）和 CSV（列：id, game, set, q, opt1~opt4, answer, vibe, explain；answer 和 vibe 序号从 1 开始）。整批一起校验，有任何错误就整批不导入。</p>
      <div class="field"><label>文件</label><input type="file" id="impFile" accept=".json,.csv" /></div>
      <div class="field"><label>模式</label><select id="impMode"><option value="add">只新增（已存在的 id 报错）</option><option value="upsert">新增 + 覆盖同 id 的题</option></select></div>
      <div id="impReport"></div>
      <div class="actions"><button data-close>取消</button><button id="impCheck">预检</button><button class="primary" id="impGo" disabled>导入</button></div>`, (root) => {
      let payload = null
      const prep = async () => {
        const file = $('#impFile', root).files[0]
        if (!file) throw { message: '请先选择文件', errors: [] }
        payload = { text: await fileToText(file), format: /\.csv$/i.test(file.name) ? 'csv' : 'json', mode: $('#impMode', root).value }
      }
      $('#impCheck', root).onclick = async () => {
        try {
          await prep()
          const r = await api('POST', '/api/questions/import', { ...payload, dryRun: true })
          $('#impReport', root).innerHTML = `<p>新增 <b>${r.added}</b> 道，更新 <b>${r.updated}</b> 道。</p>${msgList(r.errors, [])}${r.errors.length ? '' : '<p class="muted small">预检通过。</p>'}`
          $('#impGo', root).disabled = !!r.errors.length
        } catch (e) {
          $('#impReport', root).innerHTML = msgList([e.message, ...(e.errors || [])])
          $('#impGo', root).disabled = true
        }
      }
      $('#impGo', root).onclick = async () => {
        closeModal()
        try { await write('POST', '/api/questions/import', payload, '导入完成'); render() } catch (e) { /* 已提示 */ }
      }
    })
  }

  // ---------- 题组 ----------
  VIEWS.sets = () => {
    main.innerHTML = `
      <h1>题组</h1>
      <p class="sub">首页的答题模式。每个题组至少要有 10 道题，否则当天抽不满 10 题。「正作巡礼」模式不看题组，从所有作品题里每部抽一道。</p>
      <div class="toolbar"><button class="primary" id="newSet">＋ 新建题组</button></div>
      <div class="panel" style="padding:0"><table>
        <thead><tr><th>id</th><th>名称</th><th>简介</th><th>题数</th><th>归属作品</th></tr></thead>
        <tbody>${Object.entries(S.sets).map(([id, s]) => { const n = S.questions.filter((q) => q.set === id).length; return `<tr data-id="${id}"><td><code>${id}</code></td><td>${esc(s.name)}</td><td>${esc(s.desc)}</td><td>${n}${n < 10 ? ' <span class="chip red">不足 10</span>' : ''}</td><td>${esc(gameName((S.registry.sets[id] || {}).game))}</td></tr>` }).join('')}</tbody>
      </table></div>`
    $('#newSet').onclick = () => setDialog(null)
    $$('tbody tr', main).forEach((tr) => { tr.onclick = () => setDialog(tr.dataset.id) })
  }
  function setDialog(id) {
    const s = id ? S.sets[id] : { name: '', desc: '' }
    const reg = id ? S.registry.sets[id] || {} : { game: 'series' }
    const n = id ? S.questions.filter((q) => q.set === id).length : 0
    modal(`
      <h3>${id ? `编辑题组 <code>${id}</code>` : '新建题组'}</h3>
      ${id ? '' : '<div class="field"><label>id（小写字母开头，定下后不能改）</label><input id="sId" placeholder="例：tp" /></div>'}
      <div class="field"><label>名称（首页模式卡片标题）</label><input id="sName" value="${esc(s.name)}" /></div>
      <div class="field"><label>简介（卡片副标题）</label><input id="sDesc" value="${esc(s.desc)}" /></div>
      <div class="field"><label>归属作品（素材归类用）</label><select id="sGame">${gameOptions(reg.game)}</select></div>
      <div class="field"><label>备注</label><input id="sNote" value="${esc(reg.note || '')}" /></div>
      ${id ? `<div class="field"><label>删除：题组里有 ${n} 道题${n ? '，需要先选择把它们移到哪个题组' : ''}</label><div class="row">${n ? `<select id="sMove">${setOptions('', '选择目标题组').replace(`<option value="${id}"`, `<option disabled value="${id}"`)}</select>` : ''}<button class="danger" id="sDel">删除题组</button></div></div>` : ''}
      <div class="actions"><button data-close>取消</button><button class="primary" id="sSave">保存</button></div>`, (root) => {
      $('#sSave', root).onclick = async () => {
        const body = { set: { name: $('#sName', root).value.trim(), desc: $('#sDesc', root).value.trim(), game: $('#sGame', root).value, note: $('#sNote', root).value.trim() } }
        try {
          if (id) await write('PUT', `/api/sets/${id}`, body, '题组已保存')
          else await write('POST', '/api/sets', { id: $('#sId', root).value.trim(), ...body }, '题组已新建')
          closeModal(); render()
        } catch (e) { /* 已提示 */ }
      }
      if (id) $('#sDel', root).onclick = async () => {
        const moveTo = $('#sMove', root) ? $('#sMove', root).value : undefined
        try { await write('DELETE', `/api/sets/${id}`, { moveTo }, '题组已删除'); closeModal(); render() } catch (e) { /* 已提示 */ }
      }
    })
  }

  // ---------- 作品角色 ----------
  VIEWS.cast = () => {
    const f = ui.castGame || ''
    const list = S.cast.filter((c) => !f || c.game === f)
    main.innerHTML = `
      <h1>作品角色</h1>
      <p class="sub">答题反馈里「出自《X》」旁边的小头像，按题目 id 固定从同作品的角色里挑一个。图片规格 ${S.imageSpecs.cast.size}×${S.imageSpecs.cast.size} 透明 PNG。</p>
      <div class="toolbar"><select id="cGame">${gameOptions(f, { series: false, empty: '全部作品' })}</select><span class="grow"></span><button class="primary" id="newCast">＋ 新增角色</button></div>
      <div class="grid">${list.map((c) => `<div class="card" data-id="${c.id}"><img src="${media('cast', c.id)}" alt="" loading="lazy" /><strong>${esc(c.name)}</strong><span class="muted small">${esc(gameName(c.game))} · <code>${c.id}</code></span></div>`).join('')}</div>`
    $('#cGame').onchange = (e) => { ui.castGame = e.target.value; render() }
    $('#newCast').onclick = () => castDialog(null)
    $$('.card[data-id]', main).forEach((el) => { el.onclick = () => castDialog(el.dataset.id) })
  }
  function imagePicker(current) {
    return `
      <div class="row" style="align-items:flex-start">
        <img class="preview-img" id="imgPrev" src="${current || ''}" ${current ? '' : 'style="visibility:hidden"'} />
        <div class="grow">
          <div class="drop" id="drop">把图片拖到这里，或 <a id="pick">选择文件</a><input type="file" id="imgFile" accept="image/png,image/jpeg,image/webp" hidden /></div>
          <div class="field" style="margin-top:8px"><label>处理方式</label><select id="imgMode">${modeOptions()}</select>
          <div class="hint">“自动”：已是规定尺寸的透明 PNG 原样使用；透明图自动裁边缩放；白底图自动抠图。${S.python.available ? '' : '<br>当前没有可用的 Python，只能上传已处理好的 PNG。'}</div></div>
        </div>
      </div>`
  }
  function bindImagePicker(root, state) {
    const input = $('#imgFile', root)
    const take = async (file) => { if (!file) return; state.data = await fileToDataURL(file); const p = $('#imgPrev', root); p.src = state.data; p.style.visibility = 'visible' }
    $('#pick', root).onclick = () => input.click()
    input.onchange = () => take(input.files[0])
    const drop = $('#drop', root)
    drop.ondragover = (e) => { e.preventDefault(); drop.classList.add('over') }
    drop.ondragleave = () => drop.classList.remove('over')
    drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove('over'); take(e.dataTransfer.files[0]) }
  }
  function castDialog(id) {
    const c = id ? S.cast.find((x) => x.id === id) : { id: '', game: ui.castGame || 'oot', name: '' }
    const img = {}
    modal(`
      <h3>${id ? `作品角色 <code>${id}</code>` : '新增作品角色'}</h3>
      ${id ? '' : '<div class="field"><label>id（同时是图片文件名，小写字母开头）</label><input id="cId" placeholder="例：impa_eow" /></div>'}
      <div class="row"><div class="field grow"><label>中文名</label><input id="cName" value="${esc(c.name)}" /></div>
      <div class="field grow"><label>出自作品</label><select id="cG">${gameOptions(c.game, { series: false })}</select></div></div>
      <div class="field"><label>${id ? '更换头像（可选）' : '头像图片'}</label>${imagePicker(id ? media('cast', id) : '')}</div>
      <div class="actions">${id ? '<button class="danger" id="cDel" style="margin-right:auto">删除</button>' : ''}<button data-close>取消</button><button class="primary" id="cSave">保存</button></div>`, (root) => {
      bindImagePicker(root, img)
      $('#cSave', root).onclick = async () => {
        const body = { cast: { name: $('#cName', root).value.trim(), game: $('#cG', root).value } }
        const mode = $('#imgMode', root).value
        try {
          if (!id) {
            await write('POST', '/api/cast', { cast: { id: $('#cId', root).value.trim(), ...body.cast }, image: img.data, mode }, '已新增角色')
          } else {
            if (body.cast.name !== c.name || body.cast.game !== c.game) await write('PUT', `/api/cast/${id}`, body, '已保存')
            if (img.data) await write('POST', `/api/cast/${id}/image`, { image: img.data, mode }, '头像已更换')
          }
          closeModal(); render()
        } catch (e) { /* 已提示 */ }
      }
      if (id) $('#cDel', root).onclick = async () => {
        closeModal()
        if (!(await confirmBox('删除作品角色', `确定删除 <code>${id}</code> ${esc(c.name)} 和它的头像图片？`, '删除'))) return
        try { await write('DELETE', `/api/cast/${id}`, {}, '已删除'); render() } catch (e) { /* 已提示 */ }
      }
    })
  }

  // ---------- 评价角色 ----------
  VIEWS.personas = () => {
    main.innerHTML = `
      <h1>评价角色</h1>
      <p class="sub">答完题后给出的 12 个结果档位角色（每个档位另有一批出自各部作品的扩展角色，写在 <code>src/data/roster.js</code>，头像复用作品角色图）。这里可以改文案和形象图；判定规则写在 <code>src/utils/persona.js</code> 的代码里，所以不能在这里增删角色。形象图 ${S.imageSpecs.chars.size}×${S.imageSpecs.chars.size} 透明 PNG；没有形象图时显示文字徽章。</p>
      <div class="grid">${Object.entries(S.personas).map(([id, p]) => `<div class="card" data-id="${id}">${S.files.chars.includes(id) ? `<img src="${media('chars', id)}" alt="" />` : `<div class="glyph" style="background:${esc(p.color)}">${esc(p.glyph)}</div>`}<strong>${esc(p.title)}</strong><span class="muted small">${esc(p.who)} · <code>${id}</code></span></div>`).join('')}</div>`
    $$('.card[data-id]', main).forEach((el) => { el.onclick = () => personaDialog(el.dataset.id) })
  }
  function personaDialog(id) {
    const p = S.personas[id]
    const has = S.files.chars.includes(id)
    const img = {}
    modal(`
      <h3>评价角色 <code>${id}</code></h3>
      <div class="row"><div class="field grow"><label>角色名 who</label><input id="pWho" value="${esc(p.who)}" /></div><div class="field grow"><label>称号 title</label><input id="pTitle" value="${esc(p.title)}" /></div></div>
      <div class="field"><label>评语 line</label><input id="pLine" value="${esc(p.line)}" /></div>
      <div class="row"><div class="field"><label>徽章字 glyph（1 个字）</label><input id="pGlyph" value="${esc(p.glyph)}" maxlength="2" style="width:80px" /></div>
      <div class="field"><label>徽章颜色 color</label><input type="color" id="pColor" value="${esc(p.color)}" /></div></div>
      <div class="field"><label>形象图${has ? '（可更换）' : '（目前没有，会显示文字徽章）'}</label>${imagePicker(has ? media('chars', id) : '')}</div>
      <div class="actions">${has ? '<button class="danger" id="pDelImg" style="margin-right:auto">删除形象图</button>' : ''}<button data-close>取消</button><button class="primary" id="pSave">保存</button></div>`, (root) => {
      bindImagePicker(root, img)
      $('#pSave', root).onclick = async () => {
        const persona = { who: $('#pWho', root).value, title: $('#pTitle', root).value, line: $('#pLine', root).value, glyph: $('#pGlyph', root).value, color: $('#pColor', root).value }
        const changed = Object.keys(persona).some((k) => persona[k].trim() !== p[k])
        try {
          if (changed) await write('PUT', `/api/personas/${id}`, { persona }, '已保存')
          if (img.data) await write('POST', `/api/personas/${id}/image`, { image: img.data, mode: $('#imgMode', root).value }, '形象图已更换')
          closeModal(); render()
        } catch (e) { /* 已提示 */ }
      }
      if (has) $('#pDelImg', root).onclick = async () => {
        try { await write('DELETE', `/api/personas/${id}/image`, {}, '形象图已删除'); closeModal(); render() } catch (e) { /* 已提示 */ }
      }
    })
  }

  // ---------- 图标 ----------
  VIEWS.icons = () => {
    main.innerHTML = `
      <h1>图标</h1>
      <p class="sub">界面上用到的 SVG 图标（<code>src/static/icons</code>）。可以替换现有图标；新增的图标需要在页面代码里引用才会显示。SVG 不能含脚本或外部链接，需要有 viewBox，不超过 20 KiB。</p>
      <div class="toolbar"><span class="grow"></span><button class="primary" id="newIcon">＋ 新增图标</button></div>
      <div class="grid">${Object.entries(S.registry.icons).map(([id, r]) => `<div class="card" data-id="${id}"><img src="${media('icons', id, 'svg')}" alt="" style="padding:18px" /><strong><code>${id}</code></strong><span class="muted small">${esc(r.note || '')}</span></div>`).join('')}</div>`
    $('#newIcon').onclick = () => iconDialog(null)
    $$('.card[data-id]', main).forEach((el) => { el.onclick = () => iconDialog(el.dataset.id) })
  }
  function iconDialog(id) {
    const r = id ? S.registry.icons[id] : { game: 'series', note: '' }
    let svg = null
    modal(`
      <h3>${id ? `图标 <code>${id}</code>` : '新增图标'}</h3>
      ${id ? '' : '<div class="field"><label>名字（文件名，例：bomb）</label><input id="iId" /></div>'}
      <div class="row" style="align-items:flex-start"><img class="preview-img" id="iPrev" src="${id ? media('icons', id, 'svg') : ''}" style="padding:20px;${id ? '' : 'visibility:hidden'}" />
      <div class="grow"><div class="field"><label>SVG 文件${id ? '（可选，用来替换）' : ''}</label><input type="file" id="iFile" accept=".svg,image/svg+xml" /></div>
      <div class="field"><label>归属作品</label><select id="iGame">${gameOptions(r.game)}</select></div>
      <div class="field"><label>备注</label><input id="iNote" value="${esc(r.note || '')}" /></div></div></div>
      <div class="actions">${id ? '<button class="danger" id="iDel" style="margin-right:auto">删除</button>' : ''}<button data-close>取消</button><button class="primary" id="iSave">保存</button></div>`, (root) => {
      $('#iFile', root).onchange = async (e) => { const f = e.target.files[0]; if (!f) return; svg = await fileToDataURL(f); const p = $('#iPrev', root); p.src = svg; p.style.visibility = 'visible' }
      $('#iSave', root).onclick = async () => {
        const name = id || $('#iId', root).value.trim()
        const game = $('#iGame', root).value
        const note = $('#iNote', root).value.trim()
        try {
          if (svg) await write('POST', `/api/icons/${encodeURIComponent(name)}`, { svg, game, note }, '图标已保存')
          else if (id) await write('PUT', `/api/registry/icons/${id}`, { entry: { game, note } }, '已保存')
          else throw { message: '请选择 SVG 文件', errors: [] }
          closeModal(); render()
        } catch (e) { if (e.message && !e.code) showErrors(e.message, []) }
      }
      if (id) $('#iDel', root).onclick = async () => {
        try { await write('DELETE', `/api/icons/${id}`, {}, '图标已删除'); closeModal(); render() } catch (e) { /* 已提示 */ }
      }
    })
  }

  // ---------- 素材登记 ----------
  const REG_LABEL = { characters: '评价角色形象', themes: '成绩单主题', icons: '图标', sets: '题组' }
  VIEWS.registry = () => {
    main.innerHTML = `
      <h1>素材登记</h1>
      <p class="sub">每份素材“主要出自哪部作品 / 也出现在哪些作品 / 归类理由”，用于生成 <code>docs/素材归类.md</code>，不影响 App 运行。</p>
      ${Object.entries(REG_LABEL).map(([k, label]) => `
        <h2>${label} <span class="muted small">${k}</span></h2>
        <div class="panel" style="padding:0"><table><thead><tr><th style="width:130px">id</th><th style="width:150px">主要作品</th><th style="width:200px">也出现在</th><th>备注</th></tr></thead>
        <tbody>${Object.entries(S.registry[k]).map(([id, r]) => `<tr data-k="${k}" data-id="${id}"><td><code>${id}</code></td><td>${esc(gameName(r.game))}</td><td>${(r.also || []).map((g) => `<span class="chip">${esc(gameName(g))}</span>`).join(' ')}</td><td>${esc(r.note || '')}</td></tr>`).join('')}</tbody></table></div>`).join('')}`
    $$('tbody tr', main).forEach((tr) => { tr.onclick = () => regDialog(tr.dataset.k, tr.dataset.id) })
  }
  function regDialog(kind, id) {
    const r = S.registry[kind][id]
    const also = new Set(r.also || [])
    modal(`
      <h3>${REG_LABEL[kind]} <code>${id}</code></h3>
      <div class="field"><label>主要出自</label><select id="rGame">${gameOptions(r.game)}</select></div>
      <div class="field"><label>也出现在（可多选）</label><div class="row">${games().map((g) => `<label class="small"><input type="checkbox" value="${g.id}" ${also.has(g.id) ? 'checked' : ''} /> ${esc(gameName(g.id))}</label>`).join('')}</div></div>
      <div class="field"><label>备注 / 归类理由</label><input id="rNote" value="${esc(r.note || '')}" /></div>
      <div class="actions"><button data-close>取消</button><button class="primary" id="rSave">保存</button></div>`, (root) => {
      $('#rSave', root).onclick = async () => {
        const entry = { game: $('#rGame', root).value, also: $$('input[type=checkbox]:checked', root).map((x) => x.value), note: $('#rNote', root).value.trim() }
        try { await write('PUT', `/api/registry/${kind}/${id}`, { entry }, '已保存'); closeModal(); render() } catch (e) { /* 已提示 */ }
      }
    })
  }

  // ---------- 修改记录 ----------
  VIEWS.backups = async () => {
    main.innerHTML = '<h1>修改记录</h1><p class="muted">加载中…</p>'
    const list = await api('GET', '/api/backups')
    main.innerHTML = `
      <h1>修改记录</h1>
      <p class="sub">每次写入前都会把要改动的文件备份到项目里的 <code>.admin/backups/</code>，保留最近 50 次。「撤销」会把文件恢复到那次修改之前（撤销本身也会备份，可以再撤回来）。</p>
      <div class="panel" style="padding:0"><table><thead><tr><th style="width:190px">时间 / 编号</th><th>操作</th><th>涉及文件</th><th style="width:80px"></th></tr></thead>
      <tbody>${list.map((b) => `<tr><td><code>${b.id}</code><div class="muted small">${new Date(b.time).toLocaleString()}</div></td><td>${esc(b.label)}</td><td class="small">${b.files.map((f) => esc(f.file) + (f.existed ? '' : '（新建）')).join('<br>')}</td><td><button data-restore="${b.id}">撤销</button></td></tr>`).join('') || '<tr><td colspan="4" class="muted">还没有修改记录</td></tr>'}</tbody></table></div>`
    $$('[data-restore]', main).forEach((b) => {
      b.onclick = async (e) => {
        e.stopPropagation()
        const id = b.dataset.restore
        const item = list.find((x) => x.id === id)
        if (!(await confirmBox('撤销修改', `把 ${item.files.map((f) => `<code>${esc(f.file)}</code>`).join('、')} 恢复到「${esc(item.label)}」之前的样子？<br><span class="muted small">注意：这之后对同一文件的其他修改也会一起被覆盖。</span>`, '撤销'))) return
        try { await write('POST', `/api/backups/${id}/restore`, {}, '已撤销'); render() } catch (e2) { /* 已提示 */ }
      }
    })
  }

  // ---------- 检查与打包 ----------
  VIEWS.pack = () => {
    const c = S.check
    main.innerHTML = `
      <h1>检查与打包</h1>
      <p class="sub">数据改完后重新打包，新内容才会进入 <code>release/hyrule-quiz-minitool.zip</code>。打包会先跑一遍校验，再构建 H5 并检查容器规范。</p>
      <div class="panel">
        <div class="row"><strong class="grow">${c.errors.length ? `✘ ${c.errors.length} 个错误` : '✔ 校验通过'} · ${c.warnings.length} 条提示</strong><button id="reCheck">重新校验</button><button id="runCatalog">重新生成素材总览</button><button class="primary" id="runPack" ${c.errors.length ? 'disabled title="先修正错误"' : ''}>打包小工具 zip</button></div>
        ${msgList(c.errors, c.warnings)}
      </div>
      <h2>输出</h2>
      <div class="log" id="log">${ui.job ? '' : '（还没有运行任务）'}</div>
      <p class="muted small">打包完成后请按顺序验证：创服平台模拟器 → 安卓扫码 → iOS 扫码。</p>`
    $('#reCheck').onclick = async () => { await load(); render(); toast('已重新校验') }
    $('#runCatalog').onclick = () => runJob('catalog')
    $('#runPack').onclick = () => runJob('pack')
    if (ui.job) pollJob(true)
  }
  async function runJob(kind) {
    try {
      const j = await api('POST', '/api/jobs', { kind })
      ui.job = { id: j.id, kind, since: 0, lines: [] }
      render()
    } catch (e) { showErrors(e.message, e.errors || []) }
  }
  async function pollJob(redraw) {
    const job = ui.job
    const log = $('#log')
    if (!log || !job) return
    if (redraw) log.textContent = job.lines.join('\n')
    const j = await api('GET', `/api/jobs/${job.id}?since=${job.since}`)
    job.lines.push(...j.lines)
    job.since = j.total
    if (j.lines.length) { log.textContent = job.lines.join('\n'); log.scrollTop = log.scrollHeight }
    if (j.status === 'running') return setTimeout(() => { if (view === 'pack' && ui.job === job) pollJob(false) }, 700)
    log.textContent += `\n\n${j.status === 'done' ? '✔ 完成' : `✘ 失败（退出码 ${j.code}）`}`
    toast(j.status === 'done' ? `${job.kind === 'pack' ? '打包' : '生成'}完成` : '任务失败，请看输出', j.status !== 'done')
  }

  // ---------- 启动 ----------
  ;(async () => {
    if (!TOKEN) {
      main.innerHTML = '<h1>需要口令</h1><p>请用启动服务时终端里打印的完整网址（带 <code>#token=…</code>）打开这个页面。</p>'
      return
    }
    try {
      await load()
      render()
    } catch (e) {
      main.innerHTML = `<h1>无法加载数据</h1>${msgList([e.message, ...(e.errors || [])])}`
    }
  })()
})()
