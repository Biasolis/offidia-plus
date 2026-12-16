// ---- Início --------------------------------------------------------------------
// O app abre vazio: o conteúdo só existe quando um cofre é aberto (vault.js). Enquanto isso, a tela de boas-vindas
// cobre a interface e pede para criar ou abrir um cofre.
function boot() {
  const home = newPage('')
  S.doc = normalizeDoc({ format: FORMAT, version: 1, docId: 'sem-cofre', title: 'offidia', home: home.id, modified: nowIso(), pages: [home] })
  S.expanded = new Set([S.doc.home])
  applyTheme()
  buildShell()
  bindEvents()
  moInit() // movimento: cópia que some, ouvintes antes/depois do clique
  popInit() // reabrir o botão de um popup aberto só fecha
  selInit() // campos de escolha viram o menu do app
  dtInit() // campos de data/hora viram o calendário do app
  S.pageId = S.doc.home
  setHash(S.pageId, true)
  renderAll()
  changeHooks.push(onDocChanged)
  initInputExtras()
  void vaultStartup()
  updInit() // verifica novas versões e mostra o selo
}
