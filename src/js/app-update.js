// ===================================================================
// Atualização do app: avisa quando há uma versão nova no GitHub e baixa o novo offidia.html
// ===================================================================
// O offidia.html contém só o aplicativo; os dados ficam nos cofres (vault.js). Por isso atualizar é simples: baixar o
// novo offidia.html e usá-lo no lugar do antigo — nenhum cofre é tocado.
// · Verificação: api.github.com releases/latest (sem login), no máximo a cada 12 h; o resultado fica em localStorage.
// · Download: o arquivo da tag do release em raw.githubusercontent.com (tools/release.mjs publica esse arquivo na tag).
const UPDATE_REPO = 'Biasolis/offidia-plus' // GitHub 저장소(소유자/이름). Publish 도 이 줄을 읽어 릴리즈할 곳을 정한다
const UPDATE_KEY = 'offidia-plus:update' // 마지막 확인 { at, tag, version, name, notes, url, published } · 릴리즈가 없으면 { at, none: true }
const UPDATE_AUTO_KEY = 'offidia:update-auto' // true | false. 없으면 켜짐(자동화 브라우저는 꺼짐)
const UPDATE_EVERY = 12 * 3600e3 // 자동 확인 간격
const UPDATE_RETRY = 30 * 60e3 // 확인이 네트워크에서 실패했을 때 다시 해 보기까지
const UPDATE_API = 'https://api.github.com/repos/' + UPDATE_REPO + '/releases/latest'
const UPDATE_PAGE = 'https://github.com/' + UPDATE_REPO + '/releases'
const updateRawUrl = (tag) => 'https://raw.githubusercontent.com/' + UPDATE_REPO + '/' + encodeURIComponent(tag) + '/offidia.html'
const UPD = { info: null, checking: null, timer: 0, tried: 0, busy: false }

// ---- 버전 ----
/** '1.2.3' · 'v1.2.3-beta.1' → { n: [1, 2, 3], pre: 'beta.1' }. 모르는 모양이면 null */
function verParse(v) {
  const m = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/.exec(str(v).trim())
  return m ? { n: [+m[1], +m[2], +m[3]], pre: m[4] || '' } : null
}
/** a가 b보다 새것이면 1, 같으면 0, 옛것이면 -1. 모르는 모양이 끼면 0 */
function verCmp(a, b) {
  const x = verParse(a), y = verParse(b)
  if (!x || !y) return 0
  for (let i = 0; i < 3; i++) if (x.n[i] !== y.n[i]) return x.n[i] > y.n[i] ? 1 : -1
  if (x.pre === y.pre) return 0
  if (!x.pre || !y.pre) return x.pre ? -1 : 1 // 사전 릴리즈(1.5.0-beta)는 정식(1.5.0)보다 앞
  return x.pre > y.pre ? 1 : -1
}
/** 알고 있는 새 버전 정보(없으면 null) */
const updAvailable = () => { const i = UPD.info; return isObj(i) && !i.none && verCmp(i.version, APP_VERSION) > 0 ? i : null }
const updAutoOn = () => { const v = lsGet(UPDATE_AUTO_KEY, null); return v == null ? !navigator.webdriver : !!v }
function updError(name, message) { const e = new Error(message); e.name = name; return e }

// ---- 확인 ----
function updInit() {
  const saved = lsGet(UPDATE_KEY, null)
  UPD.info = isObj(saved) && saved.repo === UPDATE_REPO ? saved : null // só vale o que foi verificado neste repositório
  renderUpdateBadge()
  updSchedule()
  // 같은 저장소를 쓰는 다른 창(다른 offidia 파일)이 확인한 결과도 배지에 반영한다
  addEventListener('storage', (e) => {
    if (e.key !== UPDATE_KEY) return
    const v = lsGet(UPDATE_KEY, null)
    UPD.info = isObj(v) && v.repo === UPDATE_REPO ? v : null
    renderUpdateBadge()
  })
}
function updSchedule() {
  clearTimeout(UPD.timer)
  if (!updAutoOn()) return
  const now = Date.now(), at = (UPD.info && +UPD.info.at) || 0
  const wait = Math.min(UPDATE_EVERY, Math.max(4000, at + UPDATE_EVERY - now, UPD.tried + UPDATE_RETRY - now))
  UPD.timer = setTimeout(() => {
    const last = (UPD.info && +UPD.info.at) || 0
    if (Date.now() - last < UPDATE_EVERY - 1000 || navigator.onLine === false) { UPD.tried = Date.now(); updSchedule(); return } // 다른 창이 이미 확인했거나 오프라인
    updCheck().catch(() => { /* 자동 확인의 실패는 조용히: 다음 차례에 다시 */ }).finally(updSchedule)
  }, wait)
}
/** releases/latest 를 묻고 결과를 저장한다(UPD.info). 실패하면 던진다. manual: 사람이 누른 확인이라 HTTP 캐시를 거치지 않는다 */
function updCheck({ manual = false } = {}) {
  if (UPD.checking) return UPD.checking
  UPD.tried = Date.now()
  UPD.checking = (async () => {
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 20000)
    let r, j = null
    try {
      r = await fetch(UPDATE_API, { headers: { Accept: 'application/vnd.github+json' }, cache: manual ? 'no-store' : 'default', signal: ctl.signal })
      if (r.ok) j = await r.json().catch(() => null)
    } catch {
      throw updError('NetworkError', ctl.signal.aborted ? tt('GitHub이 응답하지 않습니다') : tt('GitHub에 연결할 수 없습니다(오프라인?)'))
    } finally { clearTimeout(timer) }
    if (r.status === 403 || r.status === 429) { // 요청 한도: 알던 정보는 두고 시각만 남겨 한동안 묻지 않는다
      updSave({ ...(UPD.info || { none: true }), at: Date.now() })
      throw updError('RateLimit', tt('GitHub 요청 한도를 넘었습니다. 한 시간쯤 뒤에 다시 시도하세요.'))
    }
    if (!r.ok && r.status !== 404) throw updError('HttpError', tt('GitHub 응답 오류 ({status})', { status: r.status }))
    let info = { at: Date.now(), none: true } // 404: 아직 릴리즈가 없다
    const tag = isObj(j) ? str(j.tag_name).trim() : ''
    if (verParse(tag)) {
      info = { at: Date.now(), tag, version: tag.replace(/^v/, ''), name: str(j.name), notes: str(j.body).slice(0, 20000),
        url: /^https:\/\/github\.com\//.test(str(j.html_url)) ? j.html_url : UPDATE_PAGE, published: str(j.published_at) }
    }
    updSave(info)
    return info
  })().finally(() => { UPD.checking = null })
  return UPD.checking
}
function updSave(info) { UPD.info = { ...info, repo: UPDATE_REPO }; lsSet(UPDATE_KEY, UPD.info); renderUpdateBadge() }
/** ⋯ 메뉴 › 업데이트 확인 */
async function updManualCheck() {
  toast(tt('새 버전을 확인하는 중…'), 20000)
  let err = null
  try { await updCheck({ manual: true }) } catch (e) { err = e }
  hideToast()
  updSchedule()
  return openUpdateDialog(err)
}

// ---- 배지 · 메뉴 · 대화상자 ----
function renderUpdateBadge() {
  const el = ui.updBadge
  if (!el) return
  const i = updAvailable()
  el.hidden = !i
  if (!i) { el.textContent = ''; return }
  el.title = tt('새 버전 {version} — 눌러서 업데이트', { version: i.version })
  el.setAttribute('aria-label', el.title)
  el.replaceChildren(svgIcon('arrow-up'), h('span', null, tt('새 버전 {version}', { version: i.version })))
}
/** ⋯ 메뉴의 설정 칸 */
function updMenuItem() {
  const i = updAvailable()
  return i ? { label: tt('새 버전으로 업데이트…'), icon: 'arrow-up', hint: APP_VERSION + ' → ' + i.version, action: () => openUpdateDialog() }
    : { label: tt('업데이트 확인'), icon: 'refresh-cw', hint: 'v' + APP_VERSION, action: updManualCheck }
}
const updNotesEl = (md) => {
  const plain = (s) => s.replace(/\*\*(.+?)\*\*/g, '$1').replace(/`([^`]+)`/g, '$1').replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '$1')
  return h('div', { class: 'upd-notes' }, str(md).replace(/\r\n?/g, '\n').trim().split('\n').map((line) => {
    let m
    if ((m = /^#{1,6}\s+(.*)$/.exec(line))) return h('div', { class: 'upd-h' }, plain(m[1]))
    if ((m = /^\s*[-*+]\s+(.*)$/.exec(line))) return h('div', { class: 'upd-li' }, plain(m[1]))
    return line.trim() ? h('div', null, plain(line)) : h('div', { class: 'upd-gap' })
  }))
}
const updDate = (iso) => { const d = iso ? new Date(iso) : null; return d && !isNaN(d) ? d.toLocaleDateString(UI_LOCALE) : '' }
/** Diálogo de atualização: com versão nova mostra as notas e [Baixar]; sem, mostra a versão atual e o resultado da verificação. */
async function openUpdateDialog(err = null) {
  const i = updAvailable(), last = UPD.info
  const auto = h('input', { type: 'checkbox' })
  auto.checked = updAutoOn()
  auto.addEventListener('change', () => { lsSet(UPDATE_AUTO_KEY, auto.checked); updSchedule() })
  const parts = []
  if (i) {
    const date = updDate(i.published)
    parts.push(h('p', null, 'Versão atual ' + APP_VERSION + ' → nova versão ' + i.version + (date ? ' · ' + date : '')))
    if (i.notes.trim()) parts.push(updNotesEl(i.notes))
    parts.push(h('p', { class: 'x-note' }, 'Baixe o novo offidia.html e abra-o no lugar do atual. Seus cofres ficam em pastas separadas e não são alterados.'))
  } else {
    parts.push(h('p', null, err ? 'Não foi possível verificar atualizações: ' + err.message
      : last && last.none ? 'Ainda não há nenhuma versão publicada.' : 'Você está usando a versão mais recente.'))
    parts.push(h('p', null, 'Versão atual ' + APP_VERSION + (last && last.at ? ' · última verificação ' + new Date(last.at).toLocaleString(UI_LOCALE) : '')))
  }
  parts.push(h('p', { class: 'x-note' }, h('a', { href: i ? i.url : UPDATE_PAGE, target: '_blank', rel: 'noopener' }, 'Ver versões no GitHub')))
  parts.push(h('label', { class: 'x-row upd-auto' }, h('span', null, 'Verificar novas versões ao iniciar'), auto))
  const v = await modal({ title: i ? 'Nova versão ' + i.version : 'Atualização', body: h('div', { class: 'upd-body' }, parts),
    actions: i ? [{ label: 'Fechar', value: null }, { label: 'Baixar nova versão', value: 'go', primary: true }]
      : [{ label: 'Verificar de novo', value: 'check' }, { label: 'Fechar', value: null, primary: true }] })
  if (v === 'go') return updDownload(i)
  if (v === 'check') return updManualCheck()
}
/** Confere se o texto baixado é mesmo um offidia da versão esperada. */
function updCheckHtml(html, want) {
  if (!str(html).slice(0, 4000).includes('<meta name="generator" content="offidia">')) throw updError('InvalidFile', 'O arquivo baixado não é um offidia.')
  const m = /\nconst APP_VERSION = '([^'\n]+)'/.exec(html)
  if (!m || !verParse(m[1])) throw updError('InvalidFile', 'Não foi possível ler a versão do arquivo baixado.')
  if (want && m[1] !== want) throw updError('InvalidFile', 'A versão do arquivo (' + m[1] + ') é diferente da versão publicada (' + want + ').')
  return m[1]
}
async function updDownload(info) {
  if (UPD.busy || !info) return
  UPD.busy = true
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 90000)
  try {
    toast('Baixando a versão ' + info.version + '…', 90000)
    let r
    try { r = await fetch(updateRawUrl(info.tag), { cache: 'no-store', signal: ctl.signal }) } catch { throw updError('NetworkError', 'Sem conexão com o GitHub.') }
    if (!r.ok) throw updError('HttpError', r.status === 404 ? 'A versão ' + info.tag + ' não tem offidia.html publicado.' : 'Falha ao baixar (' + r.status + ').')
    const html = await r.text()
    updCheckHtml(html, info.version)
    const a = h('a', { href: URL.createObjectURL(new Blob([html], { type: 'text/html' })), download: 'offidia.html' })
    document.body.append(a); a.click(); a.remove()
    setTimeout(() => URL.revokeObjectURL(a.href), 5000)
    hideToast()
    toast('Baixado: offidia.html ' + info.version + '. Abra o novo arquivo no lugar do atual.', 7000)
  } catch (err) {
    hideToast()
    toast(err.message || String(err), 6000)
  } finally { clearTimeout(timer); UPD.busy = false }
}
