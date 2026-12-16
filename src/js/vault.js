// ===================================================================
// Cofres (vaults): o único lugar onde os dados do usuário ficam guardados.
// ===================================================================
// O offidia.html contém só o aplicativo. Todo o conteúdo vive em pastas do disco ("cofres"), como no Obsidian,
// mas aqui é possível ter vários cofres registrados e trocar entre eles sem recarregar a página.
//
// Estrutura de um cofre:
//   .offidia/vault.json   identidade do cofre + metadados do documento (título, ícone, página inicial, ordem das páginas)
//   pages/<id>.json       uma página completa (blocos, bancos de dados…): é a fonte da verdade, sem perdas
//   markdown/<título>.md  espelho legível de cada página (só gravação: o app nunca lê estes arquivos de volta)
//   assets/<chave>.<ext>  imagens e arquivos anexados, mais assets/index.json (chave → arquivo e tipo)
//
// O registro dos cofres (nome + permissão da pasta) fica no IndexedDB deste navegador; o conteúdo, só na pasta.
// Requer a File System Access API (Chrome, Edge e derivados).
const hasDirectoryPicker = typeof window.showDirectoryPicker === 'function'
const PICKER_ID = 'offidia-vault'
const VAULT_ACTIVE_KEY = 'offidia:vault-active'
const VAULT_FORMAT = 'offidia-vault'
const VAULT_META_DIR = '.offidia'
// Partes grandes do documento que ganham arquivo próprio em .offidia/ (para não reescrever vault.json inteiro a cada salvamento)
const VAULT_EXTRA_KEYS = ['trash', 'templates', 'history']
const VAULT_PACE = { write: 500, max: 2500 }

const V = {
  dir: null, id: null, name: '', createdAt: '',
  pages: new Map(),   // arquivo da página → texto gravado por último (detecta o que mudou)
  mdOf: new Map(),    // arquivo da página → nome do espelho .md
  assetIdx: new Map(),// chave do asset → { src, file, mime }
  assetIndexText: '', metaText: '', extraText: new Map(),
  sig: '', saving: false, again: false, timer: 0, firstPending: 0, error: null, savedAt: null,
  overlay: null, recs: [],
}

// ---- Registro de cofres (IndexedDB) -------------------------------------------------------
function vaultDb() {
  return new Promise((res, rej) => {
    const r = indexedDB.open('offidia-vaults', 1)
    r.onupgradeneeded = () => r.result.createObjectStore('vaults', { keyPath: 'id' })
    r.onsuccess = () => res(r.result)
    r.onerror = () => rej(r.error)
  })
}
async function vaultDbRun(mode, fn) {
  const db = await vaultDb()
  return new Promise((res, rej) => {
    const tx = db.transaction('vaults', mode)
    const rq = fn(tx.objectStore('vaults'))
    tx.oncomplete = () => { db.close(); res(rq && rq.result) }
    tx.onerror = tx.onabort = () => { db.close(); rej(tx.error) }
  })
}
async function vaultRecords() {
  try { V.recs = ((await vaultDbRun('readonly', (s) => s.getAll())) || []).sort((a, b) => (b.openedAt || 0) - (a.openedAt || 0)) } catch { V.recs = [] }
  return V.recs
}
const vaultPut = (rec) => vaultDbRun('readwrite', (s) => s.put(rec)).catch(() => {})
const vaultDel = (id) => vaultDbRun('readwrite', (s) => s.delete(id)).catch(() => {})

// ---- Arquivos ---------------------------------------------------------------------------------
async function vReadText(dir, name) {
  try { return await (await (await dir.getFileHandle(name)).getFile()).text() } catch { return null }
}
async function vWrite(dir, name, data) {
  const fh = await dir.getFileHandle(name, { create: true })
  const w = await fh.createWritable()
  try { await w.write(data) } catch (e) { try { await w.abort() } catch { /* já abortado */ } throw e }
  await w.close()
}
const vSub = (dir, name, create = true) => dir.getDirectoryHandle(name, { create })
async function vRemove(dir, name) { try { await dir.removeEntry(name) } catch { /* já não existe */ } }
/** Nome de arquivo seguro e estável para um id/chave qualquer. */
function vSafe(s) {
  const t = String(s).replace(/[^\w.-]+/g, '_').replace(/^\.+/, '').slice(0, 80) || 'x'
  return t === s ? t : t + '-' + cyrb53(String(s)).toString(36)
}
const vPageFile = (id) => vSafe(id) + '.json'
function vMdName(page) {
  const t = (page.title || 'sem-titulo').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-').replace(/-+/g, '-').slice(0, 40) || 'sem-titulo'
  return t + '-' + vSafe(page.id).slice(0, 8) + '.md'
}
const V_EXT = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif', 'image/svg+xml': 'svg', 'image/avif': 'avif',
  'text/csv': 'csv', 'text/plain': 'txt', 'application/pdf': 'pdf', 'application/json': 'json', 'audio/mpeg': 'mp3', 'video/mp4': 'mp4' }
function vDataToBlob(url) {
  const m = /^data:([^;,]*)((?:;[^;,]*)*),([\s\S]*)$/.exec(url)
  if (!m) return { mime: 'text/plain', blob: new Blob([String(url)], { type: 'text/plain' }) }
  const mime = m[1] || 'text/plain'
  let bytes
  if (/;base64/i.test(m[2])) {
    const bin = atob(m[3])
    bytes = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  } else bytes = new TextEncoder().encode(decodeURIComponent(m[3]))
  return { mime, blob: new Blob([bytes], { type: mime }) }
}
const vBlobToData = (blob) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(blob) })

// ---- Gravar ---------------------------------------------------------------------------------
function vaultSplitDoc(doc) {
  const { pages, assets, format: _f, version: _v, ...rest } = doc
  return { rest, pages: Array.isArray(pages) ? pages : [] }
}
async function vaultSignature(dir = V.dir) {
  const parts = []
  try { const f = await (await (await vSub(dir, VAULT_META_DIR, false)).getFileHandle('vault.json')).getFile(); parts.push('m' + f.lastModified + ':' + f.size) } catch { /* sem vault.json */ }
  try { for await (const [n, hd] of (await vSub(dir, 'pages', false)).entries()) if (hd.kind === 'file') { const f = await hd.getFile(); parts.push(n + f.lastModified + ':' + f.size) } } catch { /* sem pages */ }
  return parts.sort().join('|')
}
async function vaultSave() {
  if (!V.dir) return
  if (V.saving) { V.again = true; return }
  V.saving = true; V.error = null
  const rev = S.rev
  renderStatus()
  try {
    const dir = V.dir
    const pagesDir = await vSub(dir, 'pages'), mdDir = await vSub(dir, 'markdown'), assetsDir = await vSub(dir, 'assets'), metaDir = await vSub(dir, VAULT_META_DIR)
    const { rest, pages } = vaultSplitDoc(S.doc)
    for (const k of VAULT_EXTRA_KEYS) {
      const text = rest[k] === undefined ? null : JSON.stringify(rest[k])
      delete rest[k]
      if (text == null) { if (V.extraText.has(k)) { await vRemove(metaDir, k + '.json'); V.extraText.delete(k) } } else if (V.extraText.get(k) !== text) { await vWrite(metaDir, k + '.json', text); V.extraText.set(k, text) }
    }
    const want = new Set(), wantMd = new Set()
    for (const p of pages) {
      const f = vPageFile(p.id), text = JSON.stringify(p, null, 1)
      want.add(f)
      const changed = V.pages.get(f) !== text
      if (changed) { await vWrite(pagesDir, f, text); V.pages.set(f, text) }
      if (changed || !V.mdOf.has(f)) {
        let md = null
        try { md = pageToMarkdown(p) } catch { /* o espelho é opcional */ }
        const name = vMdName(p), old = V.mdOf.get(f)
        if (md != null) { await vWrite(mdDir, name, '# ' + (p.title || '') + '\n\n' + md + '\n'); if (old && old !== name) await vRemove(mdDir, old); V.mdOf.set(f, name) }
      }
      if (V.mdOf.has(f)) wantMd.add(V.mdOf.get(f))
    }
    for await (const [n] of pagesDir.entries()) if (n.endsWith('.json') && !want.has(n)) { await vRemove(pagesDir, n); V.pages.delete(n); V.mdOf.delete(n) }
    for await (const [n] of mdDir.entries()) if (n.endsWith('.md') && !wantMd.has(n)) await vRemove(mdDir, n)

    // assets
    const index = {}, keep = new Set(['index.json'])
    for (const k of docAssetKeys(S.doc)) {
      const v = S.doc.assets[k]
      let e = V.assetIdx.get(k)
      if (!e || e.src !== v) {
        const { mime, blob } = vDataToBlob(v)
        const file = vSafe(k) + '.' + (V_EXT[mime] || (/^[\w-]+\/([\w.+-]+)$/.exec(mime) || [])[1] || 'bin').replace(/[^\w]/g, '')
        await vWrite(assetsDir, file, blob)
        e = { src: v, file, mime }
        V.assetIdx.set(k, e)
      }
      index[k] = { file: e.file, mime: e.mime }
      keep.add(e.file)
    }
    for (const k of [...V.assetIdx.keys()]) if (!index[k]) V.assetIdx.delete(k)
    const idxText = JSON.stringify(index, null, 1)
    if (idxText !== V.assetIndexText) { await vWrite(assetsDir, 'index.json', idxText); V.assetIndexText = idxText }
    for await (const [n] of assetsDir.entries()) if (!keep.has(n)) await vRemove(assetsDir, n)

    const meta = JSON.stringify({ format: VAULT_FORMAT, version: 1, id: V.id, name: V.name, createdAt: V.createdAt, order: pages.map((p) => p.id), doc: rest }, null, 2)
    if (meta !== V.metaText) { await vWrite(metaDir, 'vault.json', meta); V.metaText = meta }

    V.savedAt = new Date(); V.firstPending = 0
    if (S.rev === rev) S.savedRev = rev
    V.sig = await vaultSignature()
  } catch (e) {
    V.error = e
    console.error('[offidia] erro ao salvar o cofre', e)
  } finally {
    V.saving = false
    renderStatus()
    if (V.again || (dirty() && !V.error)) { V.again = false; vaultSchedule() }
  }
}
function vaultSchedule() {
  if (!V.dir) return
  if (!V.firstPending) V.firstPending = Date.now()
  clearTimeout(V.timer)
  V.timer = setTimeout(vaultSave, Date.now() - V.firstPending > VAULT_PACE.max ? 0 : VAULT_PACE.write)
}
function flush() { clearTimeout(V.timer); return vaultSave() }

// ---- Ler --------------------------------------------------------------------------------------
/** Lê o cofre da pasta. Devolve { meta, doc, texts, assetIdx } ou null se a pasta não for um cofre. */
async function vaultRead(dir) {
  let metaDir
  try { metaDir = await vSub(dir, VAULT_META_DIR, false) } catch { return null }
  const metaText = await vReadText(metaDir, 'vault.json')
  if (metaText == null) return null
  let meta
  try { meta = JSON.parse(metaText) } catch { throw new Error('O arquivo .offidia/vault.json está corrompido.') }
  if (!isObj(meta) || meta.format !== VAULT_FORMAT) return null
  const texts = new Map(), byId = new Map()
  try {
    for await (const [n, hd] of (await vSub(dir, 'pages', false)).entries()) {
      if (hd.kind !== 'file' || !n.endsWith('.json')) continue
      const text = await (await hd.getFile()).text()
      try { const p = JSON.parse(text); if (isObj(p) && p.id) { byId.set(p.id, p); texts.set(n, text) } } catch { console.warn('[offidia] página ilegível ignorada:', n) }
    }
  } catch { /* cofre sem páginas */ }
  const pages = []
  for (const id of Array.isArray(meta.order) ? meta.order : []) if (byId.has(id)) { pages.push(byId.get(id)); byId.delete(id) }
  pages.push(...byId.values())
  const assets = {}, assetIdx = new Map()
  const idxText = await (async () => { try { return await vReadText(await vSub(dir, 'assets', false), 'index.json') } catch { return null } })()
  if (idxText) {
    let idx = {}
    try { idx = JSON.parse(idxText) } catch { /* sem anexos */ }
    const assetsDir = await vSub(dir, 'assets', false)
    for (const [k, e] of Object.entries(idx)) {
      try {
        const file = await (await assetsDir.getFileHandle(e.file)).getFile()
        const src = await vBlobToData(new Blob([await file.arrayBuffer()], { type: e.mime || file.type }))
        assets[k] = src
        assetIdx.set(k, { src, file: e.file, mime: e.mime })
      } catch { console.warn('[offidia] anexo ausente:', k) }
    }
  }
  const extraText = new Map(), extra = {}
  for (const k of VAULT_EXTRA_KEYS) { const x = await vReadText(metaDir, k + '.json'); if (x != null) { try { extra[k] = JSON.parse(x); extraText.set(k, x) } catch { console.warn('[offidia] parte ilegível ignorada:', k) } } }
  const doc = normalizeDoc({ ...(isObj(meta.doc) ? meta.doc : {}), ...extra, format: FORMAT, version: 1, pages: pages.length ? pages : [newPage('')], assets })
  return { meta, doc, texts, assetIdx, idxText: idxText || '', metaText, extraText }
}

// ---- Ativar um cofre na tela ---------------------------------------------------------------------
async function vaultActivate(rec, dir, data) {
  endRun(); closeMenu(); closePop(); hideFmt(); clearBlockSel(); hideGutter()
  if (PEEK) dropPeek()
  clearTimeout(V.timer)
  Object.assign(V, { dir, id: rec.id, name: rec.name, createdAt: data.meta.createdAt || nowIso(), pages: data.texts, mdOf: new Map(),
    assetIdx: data.assetIdx, assetIndexText: data.idxText, metaText: data.metaText, extraText: data.extraText || new Map(), error: null, saving: false, again: false, firstPending: 0, savedAt: null })
  S.doc = data.doc
  S.undo = []; S.redo = []
  S.rev++; S.savedRev = S.rev
  S.expanded = new Set(lsGet(expandKey(), [S.doc.home]))
  S.pageId = pageById(S.pageId) ? S.pageId : S.doc.home
  S.mode = 'edit'
  setHash(S.pageId, true)
  expandAncestors(S.pageId)
  renderAll()
  rec.openedAt = Date.now()
  await vaultPut(rec)
  await vaultRecords()
  flushBlockJump()
  lsSet(VAULT_ACTIVE_KEY, rec.id)
  V.sig = await vaultSignature()
  vaultHideWelcome()
}
function blankVaultDoc(name) {
  const home = newPage('Bem-vindo')
  home.icon = '👋'
  home.blocks = [
    Object.assign(newBlock('p'), { html: 'Este é o seu cofre <b>' + escapeHtml(name) + '</b>. Tudo o que você escrever é salvo em arquivos na pasta do cofre: páginas em <code>.json</code>, cópias legíveis em <code>.md</code> e anexos em <code>assets/</code>.' }),
    Object.assign(newBlock('p'), { html: 'Digite <code>/</code> para inserir blocos, ou crie uma subpágina pela barra lateral.' }),
  ]
  return normalizeDoc({ format: FORMAT, version: 1, docId: uuid(), title: name, home: home.id, modified: nowIso(), pages: [home] })
}

// ---- Fluxos: criar, abrir, trocar -----------------------------------------------------------------
async function vaultPickDir() {
  if (!hasDirectoryPicker) { toast('Este navegador não consegue acessar pastas. Use o Chrome ou o Edge.', 5000); return null }
  let dir
  try { dir = await window.showDirectoryPicker({ id: PICKER_ID, mode: 'readwrite', startIn: 'documents' }) } catch (e) {
    if (e && e.name !== 'AbortError') toast('Não foi possível abrir a pasta: ' + e.message, 5000)
    return null
  }
  if ((await dir.requestPermission({ mode: 'readwrite' })) !== 'granted') { toast('Sem permissão de escrita nesta pasta.', 5000); return null }
  return dir
}
/** Já existe um cofre registrado para esta pasta? */
async function vaultRecordFor(dir) {
  for (const r of await vaultRecords()) { try { if (await r.handle.isSameEntry(dir)) return r } catch { /* handle inválido */ } }
  return null
}
async function vaultOpenRecord(rec, { silent = false } = {}) {
  try {
    let perm = await rec.handle.queryPermission({ mode: 'readwrite' })
    if (perm !== 'granted' && !silent) perm = await rec.handle.requestPermission({ mode: 'readwrite' })
    if (perm !== 'granted') return false
    const data = await vaultRead(rec.handle)
    if (!data) { toast('A pasta "' + rec.name + '" não contém mais um cofre (.offidia/vault.json).', 5000); return false }
    if (V.dir && dirty()) await flush()
    await vaultActivate(rec, rec.handle, data)
    return true
  } catch (e) {
    console.error('[offidia] abrir cofre', e)
    toast('Não foi possível abrir o cofre: ' + (e && e.message ? e.message : e), 6000)
    return false
  }
}
/** Pergunta nome e conteúdo inicial de um cofre novo. Devolve { name, demo } ou null. */
async function vaultAskNew(defaultName) {
  const input = h('input', { type: 'text', value: defaultName, class: 'vault-name-input', 'aria-label': 'Nome do cofre' })
  const demo = h('input', { type: 'checkbox' })
  const v = await modal({ title: 'Novo cofre', body: h('div', null,
    h('p', null, 'Dê um nome ao cofre. Os arquivos serão guardados dentro da pasta escolhida.'), input,
    h('label', { class: 'x-row vault-demo' }, h('span', null, 'Incluir o documento de demonstração'), demo)),
  actions: [{ label: 'Cancelar', value: false }, { label: 'Criar cofre', value: true, primary: true }],
  onOpen: () => { input.focus(); input.select() } })
  if (!v) return null
  return { name: input.value.trim() || defaultName || 'Meu cofre', demo: demo.checked }
}
async function vaultCreateFlow() {
  const dir = await vaultPickDir()
  if (!dir) return false
  const existing = await vaultRead(dir).catch(() => null)
  if (existing) { toast('Esta pasta já é um cofre; abrindo.', 3000); return vaultOpenDir(dir) }
  let empty = true
  for await (const [n] of dir.entries()) { if (!n.startsWith('.')) { empty = false; break } }
  if (!empty && !(await modal({ title: 'A pasta não está vazia', body: 'A pasta "' + dir.name + '" já contém arquivos. O cofre adicionará as pastas pages, markdown, assets e .offidia sem apagar nada. Criar o cofre aqui?',
    actions: [{ label: 'Cancelar', value: false }, { label: 'Criar aqui', value: true, primary: true }] }))) return false
  const ask = await vaultAskNew(dir.name)
  if (!ask) return false
  const doc = ask.demo && bootDoc() ? bootDoc() : blankVaultDoc(ask.name)
  doc.docId = uuid(); doc.title = ask.name
  const rec = { id: uuid(), name: ask.name, handle: dir, openedAt: Date.now() }
  await vaultActivate(rec, dir, { meta: { createdAt: nowIso() }, doc, texts: new Map(), assetIdx: new Map(), idxText: '', metaText: '' })
  await flush()
  if (V.error) { toast('Falha ao gravar o cofre: ' + V.error.message, 6000); return false }
  toast('Cofre "' + ask.name + '" criado.', 3500)
  return true
}
async function vaultOpenDir(dir) {
  const known = await vaultRecordFor(dir)
  const data = await vaultRead(dir).catch((e) => { toast(e.message, 5000); return null })
  if (!data) return false
  const rec = known || { id: data.meta.id || uuid(), name: data.meta.name || dir.name, handle: dir }
  if (known) rec.handle = dir
  if (V.dir && dirty()) await flush()
  await vaultActivate(rec, dir, data)
  return true
}
async function vaultOpenFlow() {
  const dir = await vaultPickDir()
  if (!dir) return false
  if (await vaultRead(dir).catch(() => null)) return vaultOpenDir(dir)
  if (await modal({ title: 'Esta pasta ainda não é um cofre', body: 'A pasta "' + dir.name + '" não tem um cofre offidia. Quer transformá-la em um cofre novo?',
    actions: [{ label: 'Cancelar', value: false }, { label: 'Criar cofre aqui', value: true, primary: true }] })) {
    const ask = await vaultAskNew(dir.name)
    if (!ask) return false
    const doc = ask.demo && bootDoc() ? bootDoc() : blankVaultDoc(ask.name)
    doc.docId = uuid(); doc.title = ask.name
    const rec = { id: uuid(), name: ask.name, handle: dir, openedAt: Date.now() }
    await vaultActivate(rec, dir, { meta: { createdAt: nowIso() }, doc, texts: new Map(), assetIdx: new Map(), idxText: '', metaText: '' })
    await flush()
    return true
  }
  return false
}
async function vaultRename() {
  if (!V.dir) return
  const input = h('input', { type: 'text', value: V.name, class: 'vault-name-input', 'aria-label': 'Nome do cofre' })
  const ok = await modal({ title: 'Renomear cofre', body: h('div', null, input), actions: [{ label: 'Cancelar', value: false }, { label: 'Renomear', value: true, primary: true }], onOpen: () => { input.focus(); input.select() } })
  const name = input.value.trim()
  if (!ok || !name || name === V.name) return
  V.name = name
  const rec = (await vaultRecords()).find((r) => r.id === V.id)
  if (rec) { rec.name = name; await vaultPut(rec) }
  V.metaText = ''
  vaultSchedule(); renderStatus()
}

// ---- Mudanças feitas fora do app (outro programa, sincronizador…) -------------------------------------
async function pollDisk() {
  if (!V.dir || V.saving || document.hidden) return
  let sig
  try { sig = await vaultSignature() } catch { return }
  if (sig === V.sig) return
  if (dirty()) { V.sig = sig; toast('O cofre mudou no disco, mas você tem alterações não salvas. Elas serão gravadas por cima.', 5000); return }
  try {
    const data = await vaultRead(V.dir)
    if (!data) return
    const keepPage = S.pageId
    const rec = (await vaultRecords()).find((r) => r.id === V.id) || { id: V.id, name: V.name, handle: V.dir }
    await vaultActivate(rec, V.dir, data)
    if (pageById(keepPage)) go(keepPage, { replace: true })
    toast('Cofre atualizado com as mudanças feitas fora do offidia.', 3500)
  } catch (e) { console.warn('[offidia] recarregar cofre', e) }
}

// ---- Interface -------------------------------------------------------------------------------------------
function showBanner(kind, children) { ui.banner.replaceChildren(...children.filter(Boolean)); ui.banner.dataset.kind = kind; ui.banner.hidden = false }
function hideBanner() { if (ui.banner) { ui.banner.hidden = true; ui.banner.textContent = ''; delete ui.banner.dataset.kind } }
function renderStatus() {
  const el = ui.status
  if (!el) return
  if (!V.dir) { el.hidden = true; return }
  el.hidden = false
  let cls, text
  if (V.error) { cls = 'bad'; text = 'Erro ao salvar' } else if (V.saving || dirty()) { cls = 'busy'; text = 'Salvando…' } else { cls = 'ok'; text = V.savedAt ? 'Salvo às ' + V.savedAt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : 'Cofre carregado' }
  el.className = 'status ' + cls
  el.title = (V.error ? String(V.error.message || V.error) + '\n' : '') + 'Cofre: ' + V.name + ' — clique para o menu do cofre'
  el.replaceChildren(h('span', { class: 'dot' }), h('span', null, text), h('span', { style: 'color:var(--faint)' }, '· 📁 ' + V.name))
}
function onStatusClick() { openVaultMenu(ui.status) }
/** Itens do menu de cofres (usados no menu do documento e na área de status). */
function vaultMenuItems(others) {
  return [
    { section: 'Cofre' },
    V.dir && { label: V.name, icon: 'folder', hint: V.dir.name, off: true },
    ...(others || V.recs || []).filter((r) => r.id !== V.id).map((r) => ({ label: 'Abrir "' + r.name + '"', icon: 'folder', hint: r.handle && r.handle.name, action: () => void vaultOpenRecord(r) })),
    { label: 'Novo cofre…', icon: 'plus', action: () => void vaultCreateFlow() },
    { label: 'Abrir pasta como cofre…', icon: 'folder', action: () => void vaultOpenFlow() },
    V.dir && { label: 'Renomear cofre…', icon: '✎', action: () => void vaultRename() },
    V.dir && { label: 'Salvar agora', icon: 'save', hint: 'Ctrl+S', action: () => void saveNow() },
    { label: 'Gerenciar cofres…', icon: 'settings', action: () => void vaultShowWelcome() },
  ].filter(Boolean)
}
async function openVaultMenu(anchor) {
  const others = await vaultRecords()
  openMenu(anchor.getBoundingClientRect(), vaultMenuItems(others), { keyboard: true, cls: 'doc-menu' })
}

// ---- Tela de boas-vindas (primeiro passo ao abrir o app) ----------------------------------------------------
function vaultHideWelcome() {
  if (V.overlay) { V.overlay.remove(); V.overlay = null }
  document.body.classList.remove('vault-locked')
}
async function vaultShowWelcome(opts = {}) {
  const dismissible = !!V.dir
  if (!V.overlay) { V.overlay = h('div', { class: 'vault-welcome', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Cofres' }); document.body.append(V.overlay) }
  document.body.classList.add('vault-locked')
  const recs = await vaultRecords()
  const list = recs.length ? h('div', { class: 'vault-list' }, recs.map((r) => h('div', { class: 'vault-item' + (r.id === V.id ? ' current' : '') },
    h('button', { type: 'button', class: 'vault-open', onclick: () => void vaultOpenRecord(r) },
      h('b', null, '📁 ' + r.name), h('small', null, (r.handle && r.handle.name ? r.handle.name + ' · ' : '') + (r.openedAt ? 'aberto em ' + new Date(r.openedAt).toLocaleDateString('pt-BR') : ''))),
    h('button', { type: 'button', class: 'vault-forget', title: 'Remover da lista (não apaga os arquivos)', 'aria-label': 'Remover da lista', onclick: async () => { await vaultDel(r.id); if (r.id === V.id) toast('O cofre aberto continua ativo até você trocar de cofre.', 3500); void vaultShowWelcome() } }, '✕')))) : null
  V.overlay.replaceChildren(h('div', { class: 'vault-card' },
    dismissible && h('button', { type: 'button', class: 'vault-close', 'aria-label': 'Fechar', onclick: vaultHideWelcome }, '✕'),
    h('h1', null, 'offidia'),
    h('p', { class: 'vault-lead' }, recs.length ? 'Escolha um cofre ou crie um novo.' : 'Para começar, crie um cofre: uma pasta no seu computador onde todas as suas notas ficam guardadas.'),
    !hasDirectoryPicker && h('p', { class: 'vault-warn' }, 'Este navegador não permite acessar pastas. Abra o offidia no Chrome ou no Edge.'),
    opts.message && h('p', { class: 'vault-warn' }, opts.message),
    list,
    h('div', { class: 'vault-actions' },
      h('button', { type: 'button', class: 'primary', disabled: !hasDirectoryPicker, onclick: () => void vaultCreateFlow() }, 'Criar novo cofre'),
      h('button', { type: 'button', disabled: !hasDirectoryPicker, onclick: () => void vaultOpenFlow() }, 'Abrir pasta como cofre')),
    h('p', { class: 'vault-note' }, 'Você pode ter vários cofres e trocar entre eles quando quiser. Páginas ficam em .json, com cópia legível em .md.')))
}

// ---- Início do app: abre o último cofre ou mostra a boas-vindas ------------------------------------------------
async function vaultStartup() {
  const recs = await vaultRecords()
  const activeId = lsGet(VAULT_ACTIVE_KEY, null)
  const rec = recs.find((r) => r.id === activeId) || null
  if (rec && (await vaultOpenRecord(rec, { silent: true }))) return true
  await vaultShowWelcome(rec ? { message: 'O navegador precisa da sua permissão para reabrir "' + rec.name + '". Clique no cofre abaixo.' } : {})
  return false
}
