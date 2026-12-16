// Cofres: criar, gravar em arquivos, reabrir ao recarregar, vários cofres e troca entre eles.
// O seletor de pastas é trocado por pastas do OPFS (mesma interface de FileSystemDirectoryHandle).
const H = require('./lib/harness'), { chromium, ok, eq } = H

const fakePicker = () => {
  window.__dirs = []
  window.showDirectoryPicker = async () => {
    const root = await navigator.storage.getDirectory()
    return root.getDirectoryHandle(window.__nextDir || 'v' + Date.now(), { create: true })
  }
}
const files = (page) => page.evaluate(async () => {
  const root = await navigator.storage.getDirectory(), out = {}
  const walk = async (d, p) => { for await (const [n, h] of d.entries()) { if (h.kind === 'directory') await walk(h, p + n + '/'); else out[p + n] = await (await h.getFile()).text() } }
  await walk(root, '')
  return out
})

;(async () => {
  const br = await chromium.launch()
  try {
    const ctx = await br.newContext({ locale: 'pt-BR', viewport: { width: 1300, height: 900 } })
    await ctx.addInitScript(fakePicker)
    const page = await ctx.newPage(); page.setDefaultTimeout(8000)
    const errs = H.watchErrors(page)
    const file = H.copy('vault.html', 'empty')
    await page.goto(H.url(file))
    await page.waitForSelector('.vault-welcome')
    ok(await page.isVisible('.vault-welcome .primary'), 'a primeira tela pede para criar um cofre')

    // criar o cofre A
    await page.evaluate(() => { window.__nextDir = 'cofre-a' })
    await page.click('.vault-welcome .primary')
    await page.fill('.vault-name-input', 'Cofre A')
    await page.click('.modal .primary')
    await page.waitForSelector('.vault-welcome', { state: 'detached' })
    let f = await files(page)
    ok(!!f['cofre-a/.offidia/vault.json'] && Object.keys(f).some((k) => /^cofre-a\/pages\/.+\.json$/.test(k)) && Object.keys(f).some((k) => /^cofre-a\/markdown\/.+\.md$/.test(k)), 'o cofre grava vault.json, pages/*.json e markdown/*.md', Object.keys(f))
    eq('o cofre guarda o nome', JSON.parse(f['cofre-a/.offidia/vault.json']).name, 'Cofre A')

    // editar e esperar o salvamento
    await page.click('[data-edit]')
    await page.keyboard.type('texto do teste')
    await page.waitForFunction(() => /Salvo/.test(document.querySelector('.status')?.textContent || ''), null, { timeout: 8000 })
    f = await files(page)
    ok(Object.entries(f).some(([k, v]) => k.startsWith('cofre-a/pages/') && v.includes('texto do teste')), 'a edição chega ao arquivo da página')

    // recarregar: reabre sozinho
    await page.reload()
    await page.waitForFunction(() => window.offidia && window.offidia.status().vault)
    eq('recarregar reabre o último cofre', await page.evaluate(() => window.offidia.status().vault.name), 'Cofre A')
    ok(JSON.stringify(await page.evaluate(() => window.offidia.doc())).includes('texto do teste'), 'o conteúdo volta do disco')

    // segundo cofre e troca
    await page.evaluate(() => { window.__nextDir = 'cofre-b' })
    await page.click('.ws-name')
    await page.click('.menu >> text=Novo cofre…')
    await page.fill('.vault-name-input', 'Cofre B')
    await page.click('.modal .primary')
    await page.waitForFunction(() => window.offidia.status().vault && window.offidia.status().vault.name === 'Cofre B')
    eq('dois cofres registrados', (await page.evaluate(() => window.offidia.vaults())).map((v) => v.name).sort(), ['Cofre A', 'Cofre B'])
    await page.click('.ws-name')
    await page.click('.menu >> text=Abrir "Cofre A"')
    await page.waitForFunction(() => window.offidia.status().vault.name === 'Cofre A')
    ok(JSON.stringify(await page.evaluate(() => window.offidia.doc())).includes('texto do teste'), 'trocar de cofre carrega o outro conteúdo')
    ok(!errs.length, 'sem erros no console', errs)
    await ctx.close()
  } finally { await br.close() }
})()
