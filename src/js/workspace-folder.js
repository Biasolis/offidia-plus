// ===================================================================
// WS. Pasta de trabalho multi-arquivo (File System Access API)
// Salva cada página como .md + estrutura em workspace.json + assets/
// ===================================================================
const hasDirectoryPicker = typeof window.showDirectoryPicker === 'function'

const WS = {
  dir: null,        // FileSystemDirectoryHandle da pasta raiz
  pagesDir: null,   // FileSystemDirectoryHandle de pages/
  assetsDir: null,  // FileSystemDirectoryHandle de assets/
  saving: false,
  timer: 0,
  firstPending: 0,
  error: null,
  savedAt: null,
}

// ---- Utilitários de arquivo -----------------------------------------------
async function wsReadText(handle) {
  const file = await handle.getFile()
  return file.text()
}
async function wsWriteText(handle, text) {
  const w = await handle.createWritable()
  try { await w.write(text) } catch (e) { try { await w.abort() } catch { /**/ } throw e }
  await w.close()
}
async function wsGetDir(parent, name, create = true) {
  return parent.getDirectoryHandle(name, { create })
}
async function wsGetFile(dir, name, create = true) {
  return dir.getFileHandle(name, { create })
}

// ---- Serialização YAML mínima (front-matter) --------------------------------
function wsYamlEsc(s) {
  if (typeof s !== 'string') return String(s)
  if (/[:\n"'\\#]/.test(s) || s !== s.trim()) return JSON.stringify(s)
  return s
}
function wsYamlStringify(obj) {
  return Object.entries(obj)
    .filter(([, v]) => v != null && v !== '')
    .map(([k, v]) => k + ': ' + wsYamlEsc(v))
    .join('\n')
}
function wsParseYaml(text) {
  const obj = {}
  for (const line of text.split('\n')) {
    const m = line.match(/^(\w[\w-]*):\s*(.*)$/)
    if (!m) continue
    let val = m[2].trim()
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      try { val = JSON.parse(val) } catch { val = val.slice(1, -1) }
    }
    obj[m[1]] = val
  }
  return obj
}

// ---- Blocos ↔ Markdown ------------------------------------------------------
function wsBlockToMd(block, indent = '') {
  const t = block.t || 'p'
  const html = block.html || ''
  const plain = html.replace(/<[^>]+>/g, '')

  if (t === 'hr' || t === 'divider') return indent + '---'
  if (t === 'h1') return indent + '# ' + plain
  if (t === 'h2') return indent + '## ' + plain
  if (t === 'h3') return indent + '### ' + plain
  if (t === 'bullet') return indent + '- ' + plain
  if (t === 'number') return indent + '1. ' + plain
  if (t === 'todo') return indent + (block.checked ? '- [x] ' : '- [ ] ') + plain
  if (t === 'quote') return indent + '> ' + plain
  if (t === 'code') {
    const lang = block.lang || ''
    const content = block.code || plain
    return indent + '```' + lang + '\n' + content + '\n' + indent + '```'
  }
  if (t === 'callout') return indent + '> **' + (block.icon || '💡') + '** ' + plain
  if (t === 'img') return indent + '![' + (block.alt || '') + '](' + (block.src || '') + ')'
  if (t === 'math') return indent + '$$\n' + (block.tex || '') + '\n$$'
  if (t === 'embed') return indent + '[embed](' + (block.url || '') + ')'
  if (t === 'bookmark') return indent + '[' + (block.title || block.url || '') + '](' + (block.url || '') + ')'
  if (t === 'db') return indent + '<!-- db:' + (block.dbId || '') + ' -->'
  if (t === 'cols' || t === 'col') {
    const children = (block.children || []).map(c => wsBlockToMd(c, indent + '  ')).join('\n')
    return children
  }
  // parágrafo padrão
  if (plain) return indent + plain
  return ''
}
function wsBlocksToMd(blocks) {
  const lines = []
  for (const b of (blocks || [])) {
    const line = wsBlockToMd(b)
    if (line !== '') lines.push(line)
  }
  return lines.join('\n\n')
}

// Markdown simples → array de blocos (apenas leitura; preserva o original se possível)
function wsMdToBlocks(md) {
  const blocks = []
  const lines = md.split('\n')
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    if (!line.trim()) { i++; continue }
    // Código
    const codeFence = line.match(/^```(\w*)$/)
    if (codeFence) {
      const lang = codeFence[1]
      const codeLines = []
      i++
      while (i < lines.length && !lines[i].startsWith('```')) { codeLines.push(lines[i]); i++ }
      i++ // pula ```
      blocks.push({ t: 'code', lang, code: codeLines.join('\n') })
      continue
    }
    // Math
    if (line.trim() === '$$') {
      const texLines = []
      i++
      while (i < lines.length && lines[i].trim() !== '$$') { texLines.push(lines[i]); i++ }
      i++
      blocks.push({ t: 'math', tex: texLines.join('\n') })
      continue
    }
    // HR
    if (/^---+$/.test(line.trim())) { blocks.push({ t: 'hr' }); i++; continue }
    // Headings
    let m
    if ((m = line.match(/^(#{1,3})\s+(.*)/))) {
      const level = m[1].length
      blocks.push({ t: 'h' + level, html: m[2] })
      i++; continue
    }
    // Todo
    if ((m = line.match(/^- \[(x| )\] (.*)/))) {
      blocks.push({ t: 'todo', checked: m[1] === 'x', html: m[2] })
      i++; continue
    }
    // Bullet
    if ((m = line.match(/^- (.*)/))) {
      blocks.push({ t: 'bullet', html: m[1] })
      i++; continue
    }
    // Numbered
    if ((m = line.match(/^\d+\. (.*)/))) {
      blocks.push({ t: 'number', html: m[1] })
      i++; continue
    }
    // Quote
    if ((m = line.match(/^> (.*)/))) {
      blocks.push({ t: 'quote', html: m[1] })
      i++; continue
    }
    // Imagem
    if ((m = line.match(/^!\[([^\]]*)\]\(([^)]*)\)/))) {
      blocks.push({ t: 'img', alt: m[1], src: m[2] })
      i++; continue
    }
    // DB placeholder
    if ((m = line.match(/^<!-- db:([^>]*) -->/))) {
      blocks.push({ t: 'db', dbId: m[1] })
      i++; continue
    }
    // Parágrafo
    blocks.push({ t: 'p', html: line })
    i++
  }
  return blocks
}

// ---- Serialização de páginas ------------------------------------------------
function wsPageToMd(page) {
  const meta = {
    id: page.id,
    title: page.title || '',
    icon: page.icon,
    cover: page.cover,
    created: page.created,
    modified: page.modified,
  }
  const fm = wsYamlStringify(meta)
  const body = wsBlocksToMd(page.blocks)
  return '---\n' + fm + '\n---\n\n' + body
}

function wsParseMdPage(text) {
  const fmMatch = text.match(/^---\n([\s\S]*?)\n---\n\n?([\s\S]*)$/)
  if (!fmMatch) {
    return { id: uuid(), title: 'Página', blocks: wsMdToBlocks(text), modified: nowIso() }
  }
  const meta = wsParseYaml(fmMatch[1])
  const blocks = wsMdToBlocks(fmMatch[2])
  return {
    id: meta.id || uuid(),
    title: meta.title || '',
    icon: meta.icon || undefined,
    cover: meta.cover || undefined,
    created: meta.created || undefined,
    modified: meta.modified || nowIso(),
    blocks,
  }
}

// ---- Slug seguro para nome de arquivo ----------------------------------------
function wsPageSlug(page) {
  const title = (page.title || 'pagina').toLowerCase()
    .replace(/[^\w\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-').trim() || 'pagina'
  return page.id.slice(0, 8) + '-' + title.slice(0, 40) + '.md'
}

// ---- workspace.json ---------------------------------------------------------
function wsBuildJson() {
  const doc = S.doc
  const pages = (doc.pages || []).map(p => ({
    id: p.id,
    title: p.title || '',
    slug: wsPageSlug(p),
    icon: p.icon,
    parent: p.parent || undefined,
  }))
  return JSON.stringify({
    format: 'offidia-workspace',
    version: 1,
    docId: doc.docId,
    title: doc.title || '',
    home: doc.home,
    modified: doc.modified,
    pages,
  }, null, 2)
}

// ---- Salvar uma página -------------------------------------------------------
async function wsSavePage(page) {
  if (!WS.pagesDir) return
  const slug = wsPageSlug(page)
  const fh = await wsGetFile(WS.pagesDir, slug)
  await wsWriteText(fh, wsPageToMd(page))
}
async function wsDeletePage(slug) {
  if (!WS.pagesDir) return
  try { await WS.pagesDir.removeEntry(slug) } catch { /**/ }
}

// ---- Salvar assets ----------------------------------------------------------
async function wsSaveAssets() {
  if (!WS.assetsDir || !S.doc.assets) return
  for (const [key, val] of Object.entries(S.doc.assets || {})) {
    try {
      let blob
      if (typeof val === 'string' && val.startsWith('data:')) {
        const res = await fetch(val)
        blob = await res.blob()
      } else if (val instanceof Blob) {
        blob = val
      } else continue
      const ext = blob.type.split('/')[1] || 'bin'
      const fh = await wsGetFile(WS.assetsDir, key + '.' + ext)
      const w = await fh.createWritable()
      try { await w.write(blob) } finally { await w.close() }
    } catch (e) { console.warn('[offidia] asset não salvo:', key, e) }
  }
}

// ---- Save completo ----------------------------------------------------------
async function wsSaveAll() {
  if (!WS.dir || WS.saving) return
  WS.saving = true
  WS.error = null
  try {
    // Garantir subpastas
    WS.pagesDir = await wsGetDir(WS.dir, 'pages')
    WS.assetsDir = await wsGetDir(WS.dir, 'assets')

    // Salvar todas as páginas
    const slugSet = new Set()
    for (const page of (S.doc.pages || [])) {
      await wsSavePage(page)
      slugSet.add(wsPageSlug(page))
    }

    // Remover páginas deletadas
    for await (const [name] of WS.pagesDir.entries()) {
      if (name.endsWith('.md') && !slugSet.has(name)) {
        await wsDeletePage(name)
      }
    }

    // Salvar workspace.json
    const wjFh = await wsGetFile(WS.dir, 'workspace.json')
    await wsWriteText(wjFh, wsBuildJson())

    // Salvar assets
    await wsSaveAssets()

    WS.savedAt = new Date()
    WS.firstPending = 0
    S.savedRev = S.rev
    renderWsStatus()
  } catch (e) {
    WS.error = e
    console.error('[offidia] erro ao salvar pasta de trabalho', e)
    renderWsStatus()
  } finally {
    WS.saving = false
  }
}

// ---- Debounce ---------------------------------------------------------------
const WS_PACE = { write: 600, max: 3000 }
function scheduleWorkspaceSave() {
  if (!WS.dir) return
  if (!WS.firstPending) WS.firstPending = Date.now()
  clearTimeout(WS.timer)
  const delay = Date.now() - WS.firstPending > WS_PACE.max ? 0 : WS_PACE.write
  WS.timer = setTimeout(flushWorkspace, delay)
}
function flushWorkspace() {
  clearTimeout(WS.timer)
  return wsSaveAll()
}

// ---- Status -----------------------------------------------------------------
function renderWsStatus() {
  if (!ui.status) return
  if (!WS.dir) return
  let cls = '', text
  if (WS.error) { cls = 'bad'; text = 'Erro ao salvar pasta' }
  else if (WS.saving || dirty()) { cls = 'busy'; text = 'Salvando pasta…' }
  else { cls = 'ok'; text = WS.savedAt ? 'Pasta salva ' + WS.savedAt.toLocaleTimeString('pt-BR') : 'Pasta salva' }
  ui.status.className = 'status edit-only ' + cls
  ui.status.title = 'Pasta de trabalho: ' + (WS.dir.name || '')
  ui.status.replaceChildren(...[
    h('span', { class: 'dot' }),
    h('span', null, text),
    h('span', { style: 'color:var(--faint)' }, '· 📁 ' + (WS.dir.name || '')),
  ])
}

// ---- Carregar pasta de trabalho -----------------------------------------------
async function wsLoad(dir) {
  WS.dir = dir
  WS.pagesDir = null
  WS.assetsDir = null
  try {
    WS.pagesDir = await wsGetDir(dir, 'pages', false)
    WS.assetsDir = await wsGetDir(dir, 'assets', false)
  } catch { /**/ }

  // Ler workspace.json
  let ws
  try {
    const wjFh = await dir.getFileHandle('workspace.json')
    const text = await wsReadText(wjFh)
    ws = JSON.parse(text)
  } catch { return false }

  if (ws.format !== 'offidia-workspace') return false

  // Carregar páginas
  const pages = []
  for (const entry of (ws.pages || [])) {
    if (!WS.pagesDir) break
    try {
      const fh = await WS.pagesDir.getFileHandle(entry.slug)
      const text = await wsReadText(fh)
      const page = wsParseMdPage(text)
      pages.push({ ...page, id: entry.id, title: entry.title || page.title })
    } catch {
      // Página não encontrada — cria vazia
      pages.push({ id: entry.id, title: entry.title || 'Página', blocks: [] })
    }
  }
  if (!pages.length) {
    const p = newPage('')
    pages.push(p)
  }

  const doc = normalizeDoc({
    format: FORMAT,
    version: 1,
    docId: ws.docId || uuid(),
    title: ws.title || '',
    home: ws.home || pages[0].id,
    modified: ws.modified || nowIso(),
    pages,
  })

  endRun()
  S.doc = doc
  S.rev++
  S.savedRev = S.rev
  S.undo = []; S.redo = []
  if (!pageById(S.pageId)) S.pageId = S.doc.home
  renderAll()
  return true
}

// ---- Desconectar ------------------------------------------------------------
function wsDisconnect() {
  clearTimeout(WS.timer)
  WS.dir = null
  WS.pagesDir = null
  WS.assetsDir = null
  WS.saving = false
  WS.timer = 0
  WS.firstPending = 0
  WS.error = null
  WS.savedAt = null
}

// ---- Abrir pasta de trabalho (ponto de entrada público) ----------------------
async function openFolderWorkspace() {
  if (!hasDirectoryPicker) {
    toast('Seu navegador não suporta abertura de pastas. Use Chrome ou Edge.', 5000)
    return
  }
  let dir
  try {
    dir = await window.showDirectoryPicker({ mode: 'readwrite', startIn: 'documents' })
  } catch (e) {
    if (e && e.name !== 'AbortError') toast('Não foi possível abrir a pasta: ' + e.message, 4000)
    return
  }

  // Verificar permissão de escrita
  const perm = await dir.requestPermission({ mode: 'readwrite' })
  if (perm !== 'granted') { toast('Permissão de escrita negada para a pasta.', 4000); return }

  // Se já existe workspace.json, carregar; senão criar nova pasta de trabalho
  let loaded = false
  try {
    await dir.getFileHandle('workspace.json')
    loaded = await wsLoad(dir)
  } catch { loaded = false }

  if (!loaded) {
    // Nova pasta de trabalho — salvar documento atual nela
    WS.dir = dir
    WS.pagesDir = null
    WS.assetsDir = null
    await flushWorkspace()
    toast('Pasta de trabalho criada em "' + dir.name + '". Páginas salvas como .md', 4000)
  } else {
    toast('Pasta de trabalho "' + dir.name + '" aberta. ' + (S.doc.pages || []).length + ' página(s) carregada(s).', 4000)
  }

  if (S.mode !== 'edit') setMode('edit')
}
