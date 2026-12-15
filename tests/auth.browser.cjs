const assert = require('node:assert/strict');
const { test, before, after } = require('node:test');
const { chromium } = require('playwright');

const url = process.env.ACCOUNTS_URL || 'http://localhost:3000/';
const session = {
  user: { id: '00000000-0000-4000-8000-000000000001', email: 'teste@example.org' },
  access_token: 'test-only', refresh_token: 'test-refresh', token_type: 'bearer', expires_in: 3600
};
const outage = { status: 526, contentType: 'text/html', body: 'Invalid SSL certificate' };
let browser;

before(async () => {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
});
after(async () => browser?.close());

async function openApp(t, handleAuth, { expired = false, blockSdk = false, handleData } = {}) {
  const page = await browser.newPage();
  t.after(() => page.close());
  page.setDefaultTimeout(5000);
  if (blockSdk) {
    await page.route('https://cdn.jsdelivr.net/**/supabase.js', route => route.abort());
  } else if (process.env.SUPABASE_JS) {
    await page.route('https://cdn.jsdelivr.net/**/supabase.js', route => route.fulfill({
      path: process.env.SUPABASE_JS, headers: { 'Access-Control-Allow-Origin': '*' }
    }));
  }
  await page.route('**/supabase-config.js*', route => route.fulfill({
    contentType: 'text/javascript',
    body: "const SaldoConfig = { url: 'https://teste.supabase.co', publishableKey: 'test-only' };"
  }));
  await page.route('https://*.supabase.co/**', route => {
    const request = new URL(route.request().url());
    if (request.pathname === '/rest/v1/saldo_account_data') return handleData ? handleData(route) : route.fulfill({ json: [] });
    return handleAuth(route);
  });
  if (expired) {
    await page.addInitScript(saved => {
      if (!sessionStorage.seeded) {
        localStorage.setItem('sb-teste-auth-token', JSON.stringify(saved));
        sessionStorage.seeded = '1';
      }
    }, { ...session, expires_at: 1 });
  }
  await page.goto(url);
  return page;
}

test('preserva a sessão após o erro 526 e permite abrir o painel ao tentar novamente', async t => {
  let restored = false;
  const page = await openApp(t, route => route.fulfill(restored ? { json: session } : outage), { expired: true });
  const retry = page.getByRole('button', { name: 'Tentar novamente' });
  await retry.waitFor();
  assert.match(await page.locator('#access-panel').innerText(), /indisponível/i);
  assert.equal(await page.locator('.shell').isVisible(), false);
  restored = true;
  await retry.click();
  await page.getByRole('heading', { name: 'Visão geral' }).waitFor();
});

test('diferencia serviço indisponível de senha incorreta e libera uma nova tentativa', async t => {
  let result = outage;
  const page = await openApp(t, route => route.fulfill(result));
  await page.fill('[name=email]', session.user.email);
  await page.fill('[name=password]', 'teste-local');
  const submit = page.getByRole('button', { name: 'Entrar', exact: true });
  await submit.click();
  await page.locator('#access-status').waitFor();
  assert.match(await page.locator('#access-status').innerText(), /indisponível/i);
  assert.ok(await submit.isEnabled());
  result = { status: 400, json: { error_code: 'invalid_credentials', msg: 'Invalid login credentials' } };
  await submit.click();
  await page.getByText(/e-mail ou senha incorretos/i).waitFor();
  result = { json: session };
  await submit.click();
  await page.getByRole('heading', { name: 'Visão geral' }).waitFor();
});

test('informa a indisponibilidade na recuperação de senha sem prometer o envio de e-mail', async t => {
  const page = await openApp(t, route => route.fulfill(outage));
  await page.getByText('Esqueci minha senha').click();
  await page.fill('[name=email]', session.user.email);
  await page.getByText('Enviar link').click();
  await page.locator('#access-status').waitFor();
  assert.match(await page.locator('#access-status').innerText(), /indisponível/i);
  assert.ok(await page.getByText('Enviar link').isEnabled());
});

test('oferece nova tentativa se a renovação da sessão não responder', async t => {
  const page = await openApp(t, () => {}, { expired: true });
  await page.getByRole('button', { name: 'Tentar novamente' }).waitFor({ timeout: 12000 });
  assert.equal(await page.locator('.shell').isVisible(), false);
});

test('limita as chamadas durante uma falha de rede e aceita a renovação automática posterior', async t => {
  const requests = [];
  const page = await openApp(t, route => {
    requests.push(Date.now());
    if (requests.length === 1) return route.abort('failed');
    return route.fulfill({ json: session });
  }, { expired: true });
  await page.getByRole('button', { name: 'Tentar novamente' }).waitFor();
  await page.getByRole('heading', { name: 'Visão geral' }).waitFor({ timeout: 10000 });
  assert.equal(requests.length, 2);
  assert.ok(requests[1] - requests[0] >= 5000);
});

test('volta ao login quando a sessão realmente expirou', async t => {
  const page = await openApp(t, route => route.fulfill({
    status: 400, json: { error_code: 'refresh_token_not_found', msg: 'Invalid refresh token' }
  }), { expired: true });
  await page.getByRole('heading', { name: 'Entrar no Accounts' }).waitFor();
  assert.equal(await page.locator('.shell').isVisible(), false);
});

test('libera o botão de login depois de uma requisição sem resposta', async t => {
  const page = await openApp(t, () => {});
  await page.fill('[name=email]', session.user.email);
  await page.fill('[name=password]', 'teste-local');
  const submit = page.getByRole('button', { name: 'Entrar', exact: true });
  await submit.click();
  await page.locator('#access-status').waitFor({ timeout: 12000 });
  assert.ok(await submit.isEnabled());
  assert.match(await page.locator('#access-status').innerText(), /conexão|indisponível/i);
});

test('permite tentar de novo se o navegador não carregar a biblioteca de autenticação', async t => {
  const page = await openApp(t, route => route.abort(), { blockSdk: true });
  await page.getByRole('button', { name: 'Tentar novamente' }).waitFor();
  assert.equal(await page.locator('input[type=password]').isVisible(), false);
});

test('permite entrar sem suporte nativo a AbortSignal.timeout', async t => {
  const page = await openApp(t, route => route.fulfill({ json: session }));
  await page.evaluate(() => { AbortSignal.timeout = undefined; });
  await page.fill('[name=email]', session.user.email);
  await page.fill('[name=password]', 'teste-local');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await page.getByRole('heading', { name: 'Visão geral' }).waitFor();
});

async function openDashboard(t, mobile = false) {
  const writes = [];
  const page = await openApp(t, route => route.fulfill({ json: session }), {
    handleData(route) {
      const req = route.request();
      if (req.method() === 'GET') return route.fulfill({ json: [] });
      writes.push(req.postDataJSON().payload);
      return route.fulfill({ json: [{ version: writes.length }] });
    }
  });
  if (mobile) await page.setViewportSize({ width: 390, height: 844 });
  await page.fill('[name=email]', session.user.email);
  await page.fill('[name=password]', 'teste-local');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await page.getByRole('heading', { name: 'Visão geral' }).waitFor();
  return { page, writes };
}

test('mostra e oculta a senha sem perder o valor digitado', async t => {
  const page = await openApp(t, route => route.abort());
  const input = page.locator('[name=password]');
  await input.fill('teste-local');
  await page.getByRole('button', { name: 'Mostrar senha' }).click();
  assert.equal(await input.getAttribute('type'), 'text');
  await page.getByRole('button', { name: 'Ocultar senha' }).click();
  assert.equal(await input.getAttribute('type'), 'password');
  assert.equal(await input.inputValue(), 'teste-local');
});

test('permite alternar tipo, agendar, editar e confirmar sem perder campos', async t => {
  const { page, writes } = await openDashboard(t);
  await page.getByText('Nova entrada', { exact: true }).click();
  const form = page.locator('#dialog');
  await form.locator('[name=description]').fill('Padaria');
  await form.locator('[name=amount]').fill('24,50');
  await form.getByText('Saída', { exact: true }).click();
  await form.locator('[name=category]').selectOption('Alimentação');
  await form.getByText('Adicionar subcategoria').click();
  await form.locator('[name=subcategory]').selectOption('Mercado');
  await form.getByText('Já paguei esta despesa').click();
  await form.getByText('Salvar saída').click();
  await form.waitFor({ state: 'hidden' });
  const item = writes[0].transactions[0];
  assert.equal(item.amount, 2450);
  assert.equal(item.description, 'Padaria');
  assert.equal(item.type, 'Despesa');
  assert.equal(item.status, 'Agendado');
  assert.equal(item.subcategory, 'Mercado');
  await page.getByText('Padaria').click();
  await form.getByText('Já paguei esta despesa').click();
  await form.locator('button[type=submit]').click();
  await form.waitFor({ state: 'hidden' });
  assert.deepEqual(writes[1].transactions, [{ ...item, status: 'Pago' }]);
  await page.getByRole('button', { name: 'Ocultar valores' }).click();
  assert.doesNotMatch(await page.locator('#main').innerText(), /24,50/);
  await page.keyboard.press('Control+k');
  await page.fill('#panel-search-input', 'Padaria');
  await page.locator('.quick-search-amount').waitFor();
  assert.doesNotMatch(await page.locator('#panel-search').innerText(), /24,50/);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Mostrar valores' }).click();
  assert.match(await page.locator('#main').innerText(), /24,50/);
});

test('navegação móvel dá acesso ao extrato, às metas e às recorrências', async t => {
  const { page } = await openDashboard(t, true);
  const tabs = page.locator('.bottom-nav');
  await tabs.getByText('Extrato').click();
  await page.getByRole('heading', { name: 'Lançamentos' }).waitFor();
  await tabs.getByText('Metas').click();
  await page.getByRole('heading', { name: 'Orçamento e metas' }).waitFor();
  await tabs.getByText('Mais').click();
  await page.getByRole('link', { name: 'Recorrentes', exact: true }).click();
  await page.getByRole('heading', { name: 'Recorrentes e assinaturas' }).waitFor();
  await tabs.getByText('Início').click();
  await page.getByRole('button', { name: 'Nova entrada' }).click();
  assert.ok(await page.locator('#dialog [name=amount]').isVisible());
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
});

test('atualiza o saldo ao trocar de mês e de ano depois de registrar uma entrada no celular', async t => {
  const { page, writes } = await openDashboard(t, true);
  await page.getByRole('button', { name: 'Nova entrada' }).click();
  const form = page.locator('#dialog');
  await form.locator('[name=amount]').fill('1.250,00');
  await form.locator('[name=description]').fill('Projeto');
  await form.locator('[name=date]').fill('2026-01-10');
  await form.getByRole('button', { name: 'Salvar entrada' }).click();
  await form.waitFor({ state: 'hidden' });
  assert.equal(writes[0].transactions[0].amount, 125000);
  const balance = page.locator('.balance-total strong');
  assert.match(await balance.textContent(), /1\.250,00/);
  await page.locator('[data-month="2"]').click();
  assert.match(await balance.textContent(), /R\$\s0,00/);
  await page.locator('[data-month="1"]').click();
  assert.match(await balance.textContent(), /1\.250,00/);
  await page.locator('.period-button').click();
  await page.selectOption('[data-period=year]', '2025');
  await page.getByRole('button', { name: 'Aplicar período' }).click();
  assert.match(await balance.textContent(), /R\$\s0,00/);
  assert.equal(writes.length, 1);
});
