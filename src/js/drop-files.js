// ---- 바깥에서 끌어온 파일: 이미지는 넣고, HTML 파일은 연결한다 ---------------------------
let dropCover = null, coverTimer = 0
const hasFiles = (e) => !!e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files')
function showDropCover() {
  if (!dropCover) {
    dropCover = h('div', { class: 'drop-cover' }, S.mode === 'edit' ? 'Solte imagens, arquivos ou documentos para adicionar ao cofre' : 'Solte arquivos ou pastas para importar')
    document.body.append(dropCover)
  }
  clearTimeout(coverTimer)
  coverTimer = setTimeout(hideDropCover, 250)
}
function hideDropCover() { clearTimeout(coverTimer); if (dropCover) { dropCover.remove(); dropCover = null } }
function onWindowDrop(e) {
  if (e.defaultPrevented || !hasFiles(e)) return
  e.preventDefault()
  hideDropCover()
  const items = Array.from(e.dataTransfer.items || []).filter((it) => it.kind === 'file')
  const htmlItem = items.find((it) => /\.html?$/i.test((it.getAsFile() || {}).name || ''))
  if (htmlItem) { void offidiaRouteFiles(Array.from(e.dataTransfer.files || []), { frontmatter: !!lsGet(IMPORT_KEY, {}).frontmatter }); return } // HTML do offidia ou comum: sempre importado
  if (importDrop(e)) return // .md · .zip · .json · .csv … 는 가져오기
  if (mediaDrop(e)) return
  const imgs = Array.from(e.dataTransfer.files || []).filter((f) => f.type.startsWith('image/'))
  if (!imgs.length) return
  if (S.mode !== 'edit') { toast(tt('이미지를 넣으려면 편집 모드로 바꾸세요')); return }
  if (pageLocked()) { toast(tt('잠긴 페이지입니다. 이미지를 넣으려면 잠금을 해제하세요')); return }
  const row = e.target.closest && e.target.closest('.blk')
  insertImages(imgs, row ? row.dataset.id : null)
}

