// ===================================================================
// G. Modo de edição e salvamento (o armazenamento em si está em vault.js)
// ===================================================================
function setMode(m) {
  if (S.mode === m) return
  endRun(); closeMenu(); closePop(); hideFmt(); clearBlockSel(); hideGutter()
  S.mode = m
  renderAll()
}
async function enterEdit() { setMode('edit') }
async function exitEdit() {
  setMode('view')
  if (V.dir && dirty()) await flush()
}
/** Ctrl+S: grava o cofre agora. */
async function saveNow() {
  endRun()
  if (!V.dir) { toast('Abra ou crie um cofre para salvar.', 3500); return }
  await flush()
  if (V.error) toast('Não foi possível salvar o cofre: ' + (V.error.message || V.error), 6000)
  else toast('Cofre salvo')
}
const fileSafe = (s) => s.replace(/[\\/:*?"<>|]+/g, '_').trim() || 'offidia'
function onDocChanged() {
  vaultSchedule()
  renderStatus()
}
