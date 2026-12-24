// Usage: node scripts/check-presentation.cjs [path-to-playwright-core]
// Uses an isolated browser context and only the local mock application.
const { chromium } = require(process.argv[2] || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

(async () => {
  const output = path.resolve('artifacts/presentation');
  fs.mkdirSync(output, { recursive: true });
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    const errors = [];
    const apiRequests = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('request', (request) => { if (/\/api\//.test(request.url())) apiRequests.push(request.url()); });
    await page.goto(process.env.DEMO_URL || 'http://127.0.0.1:4173', { waitUntil: 'networkidle' });
    await page.screenshot({ path: path.join(output, 'login-desktop.png'), fullPage: true });
    await page.getByRole('button', { name: 'Entrar', exact: true }).click();
    await page.getByRole('alert').waitFor();
    const login = async (username) => {
      await page.locator('#login-username').fill(username);
      await page.locator('#login-password').fill('123456');
      await page.getByRole('button', { name: 'Entrar', exact: true }).click();
    };
    await login('mariana.duarte');
    await page.getByRole('dialog', { name: 'Tour guiado do portal' }).waitFor();
    await page.keyboard.press('Escape');
    assert.equal(await page.getByRole('dialog').count(), 0);
    const searchField = page.getByPlaceholder('Buscar comunicados, pessoas, documentos ou sistemas...', { exact: true });
    await searchField.focus();
    await page.keyboard.press('Control+k');
    await page.getByRole('combobox', { name: 'Buscar páginas, pessoas e documentos' }).waitFor();
    await page.keyboard.press('Escape');
    assert.equal(await searchField.evaluate((element) => element === document.activeElement), true, 'Dialog must restore keyboard focus');
    const search = async (query) => {
      await page.keyboard.press('Control+k');
      await page.getByRole('combobox', { name: 'Buscar páginas, pessoas e documentos' }).fill(query);
    };
    await search('zzzz-sem-resultado');
    await page.getByRole('button', { name: 'Limpar busca' }).click();
    await page.getByRole('combobox', { name: 'Buscar páginas, pessoas e documentos' }).fill('dashboard');
    await page.keyboard.press('Enter');
    await page.getByRole('heading', { name: 'Visão geral executiva' }).waitFor();
    await page.screenshot({ path: path.join(output, 'dashboard-desktop.png'), fullPage: true });
    await page.getByRole('combobox', { name: 'Filtrar por estado' }).selectOption('RN');
    await page.getByText('Média ponderada pelos colaboradores das 2 unidades selecionadas.').waitFor();
    assert.equal(await page.getByRole('meter').getAttribute('aria-valuenow'), '35.6');
    await page.getByRole('button', { name: 'Modo apresentação', exact: true }).click();
    assert.equal(await page.locator('.jrca-admin-content > header').isVisible(), false);
    await page.screenshot({ path: path.join(output, 'dashboard-presentation.png'), fullPage: true });
    await page.emulateMedia({ media: 'print' });
    assert.equal(await page.getByRole('button', { name: 'Sair da apresentação' }).isVisible(), false);
    await page.emulateMedia({ media: 'screen' });
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('.jrca-admin-content > header').isVisible(), true);
    await search('Mariana Duarte');
    await page.getByRole('option', { name: /^Mariana Duarte/ }).click();
    await page.getByRole('progressbar', { name: 'Perfil completo' }).waitFor();
    await page.screenshot({ path: path.join(output, 'profile-desktop.png'), fullPage: true });
    await page.locator('[data-tour-target="perfil"]').click();
    const theme = page.getByRole('checkbox', { name: 'Cores da minha unidade' });
    await theme.check();
    assert.equal(await theme.isChecked(), true);
    await page.locator('[data-tour-target="perfil"]').click();
    await page.getByRole('button', { name: 'Notificações', exact: true }).click();
    await page.getByRole('heading', { name: 'Hoje', exact: true }).waitFor();
    await page.getByRole('heading', { name: 'Ontem', exact: true }).waitFor();
    await page.getByRole('button', { name: 'Notificações', exact: true }).click();
    await search('Central de Sistemas');
    await page.keyboard.press('Enter');
    await page.getByPlaceholder('Buscar sistema...').fill('zzzz');
    await page.getByRole('button', { name: 'Limpar busca', exact: true }).click();
    assert.equal(await page.getByPlaceholder('Buscar sistema...').inputValue(), '');
    await search('Rede Social');
    await page.keyboard.press('Enter');
    await page.locator('article').first().waitFor();
    const more = page.getByRole('button', { name: 'Continuar lendo', exact: true }).first();
    if (await more.count()) { await more.click(); assert.equal(await page.getByRole('button', { name: 'Ver menos', exact: true }).first().getAttribute('aria-expanded'), 'true'); }
    await page.getByRole('button', { name: 'Escolher reação', exact: true }).first().click();
    assert.equal(await page.getByRole('button', { name: 'Escolher reação', exact: true }).first().getAttribute('aria-expanded'), 'true');
    for (const width of [360, 390, 768]) {
      await page.setViewportSize({ width, height: 900 });
      await search('Início');
      await page.keyboard.press('Enter');
      await page.getByRole('button', { name: 'Notificações', exact: true }).waitFor();
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, `Overflow at ${width}px`);
      await page.screenshot({ path: path.join(output, `portal-${width}.png`), fullPage: true });
    }
    await page.setViewportSize({ width: 430, height: 900 });
    await search('dashboard');
    await page.keyboard.press('Enter');
    await page.getByRole('heading', { name: 'Visão geral executiva' }).waitFor();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
    await page.screenshot({ path: path.join(output, 'dashboard-mobile.png'), fullPage: true });
    await page.reload({ waitUntil: 'networkidle' });
    await login('mariana.duarte');
    assert.equal(await page.getByRole('dialog', { name: 'Tour guiado do portal' }).count(), 0, 'Tour must not repeat');
    for (const role of ['Colaborador']) {
      await page.reload({ waitUntil: 'networkidle' });
      await page.setViewportSize({ width: 390, height: 844 });
      await page.screenshot({ path: path.join(output, `login-${role.toLowerCase()}-mobile.png`), fullPage: true });
      await login('lucas.andrade');
      await page.getByRole('dialog', { name: 'Tour guiado do portal' }).waitFor();
      await page.keyboard.press('Escape');
      await search('dashboard');
      assert.equal(await page.getByRole('option', { name: 'Dashboard administrativo Indicadores e gestão' }).count(), 0, 'Admin navigation must respect the demo role');
      await page.keyboard.press('Escape');
    }
    assert.deepEqual(errors, [], 'Browser errors');
    assert.deepEqual(apiRequests, [], 'Demo must not call the backend');
    console.log('PASS: demo login, onboarding, command search, dashboard filters, presentation/print, profile, theme, notifications, empty state, social feed, responsive layouts; no backend requests or JS errors.');
    console.log(`Screenshots: ${output}`);
  } finally { await browser.close(); }
})().catch((error) => { console.error(error); process.exitCode = 1; });
