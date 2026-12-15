'use strict';

const SaldoAuth = (() => {
  const access = document.querySelector('#access');
  const panel = document.querySelector('#access-panel');
  const modes = {
    login: { title: 'Entrar no Accounts', description: 'Use seu e-mail e senha para continuar.', action: 'Entrar' },
    signup: { title: 'Criar sua conta', description: 'Use seu e-mail e escolha uma senha para começar.', action: 'Criar conta' },
    recovery: { title: 'Recuperar acesso', description: 'Enviaremos um link para você redefinir a senha.', action: 'Enviar link' },
    reset: { title: 'Definir nova senha', description: 'Escolha uma nova senha para a sua conta.', action: 'Salvar nova senha' }
  };
  let client;
  let store;
  let callbacks;
  let activeUser;
  let screen = '';
  let pending = false;
  const authTimeout = 10_000;
  const serviceUnavailable = 'O serviço de acesso está temporariamente indisponível. Verifique sua conexão e tente novamente.';
  const startupTimer = setTimeout(showStartupError, authTimeout);
  let refreshRetryAt = 0;

  function showStartupError() {
    if (screen) return;
    clearTimeout(startupTimer);
    screen = 'startup-error';
    panel.innerHTML = `<h1>Não foi possível iniciar o Accounts</h1>
      <p class="access-description" role="alert">${serviceUnavailable}</p>
      <div class="access-actions">
        <button class="button primary" data-access="reload" type="button">Tentar novamente</button>
      </div>`;
  }

  function authTimeoutSignal() {
    if (AbortSignal.timeout) return AbortSignal.timeout(authTimeout);
    const controller = new AbortController();
    setTimeout(() => controller.abort(), authTimeout);
    return controller.signal;
  }

  async function fetchWithAuthTimeout(input, options = {}) {
    const url = new URL(input instanceof Request ? input.url : input);
    if (!url.pathname.startsWith('/auth/v1/')) return fetch(input, options);

    const refreshing = url.searchParams.get('grant_type') === 'refresh_token';
    if (refreshing && Date.now() < refreshRetryAt) return new Response(null, { status: 503 });

    try {
      const signal = options.signal ?? authTimeoutSignal();
      const response = await fetch(input, { ...options, signal });
      if (response.status < 500) return response;
    } catch (error) {
      if (!refreshing || options.signal?.aborted) throw error;
    }

    if (refreshing) {
      refreshRetryAt = Date.now() + 5_000;
      showStartupError();
    }
    // Supabase JS 2.102 retries 503 but can discard a saved session on 526.
    return new Response(null, { status: 503 });
  }

  function message(text, isError = false) {
    const status = panel.querySelector('#access-status');
    status.textContent = text;
    status.classList.toggle('access-error', isError);
    status.hidden = !text;
  }

  function showForm(mode, { email = '', notice = '', error = false, focus = false } = {}) {
    screen = mode;
    access.hidden = false;
    const { title, description, action } = modes[mode];
    const emailField = mode === 'reset' ? '' : `<label>E-mail
      <span class="access-input">${icon('mail')}
        <input type="email" name="email" autocomplete="username" maxlength="254" required placeholder="voce@exemplo.com">
      </span>
    </label>`;
    const passwordField = mode === 'recovery' ? '' : `<div class="access-password">
      <label for="access-password">${mode === 'reset' ? 'Nova senha' : 'Senha'}</label>
      ${mode === 'login' ? '<button class="access-link access-forgot" data-access="recovery" type="button">Esqueci minha senha</button>' : ''}
      <div class="access-input">${icon('lock')}
        <input id="access-password" type="password" name="password" autocomplete="${mode === 'login' ? 'current-password' : 'new-password'}"
          ${mode === 'login' ? '' : 'minlength="8" aria-describedby="password-hint"'} required placeholder="••••••••••">
        <button type="button" class="icon-button" data-access="reveal" aria-label="Mostrar senha">${icon('eye')}</button>
      </div>
    </div>`;
    const passwordHint = mode === 'signup' || mode === 'reset' ? '<p id="password-hint" class="access-hint">Use pelo menos 8 caracteres.</p>' : '';
    const footer = mode === 'login'
      ? '<span>Ainda não tem conta?</span> <button class="access-link" data-access="signup" type="button">Criar conta</button>'
      : `<button class="access-link" data-access="${mode === 'reset' ? 'exit' : 'login'}" type="button">Voltar para o login</button>`;

    panel.innerHTML = `<h1 tabindex="-1">${title}</h1><p class="access-description">${description}</p>
      <form class="access-form" method="post">
        ${emailField}${passwordField}${passwordHint}
        <p id="access-status" class="access-status" role="status" hidden></p>
        <button class="button primary access-submit" type="submit">${action}</button>
      </form>
      <div class="access-footer">${footer}</div>`;
    if (email && mode !== 'reset') panel.querySelector('[name="email"]').value = email;
    message(notice, error);
    if (focus) panel.querySelector('h1').focus();
  }

  function showLoading() {
    screen = 'loading';
    access.hidden = false;
    panel.innerHTML = '<h1>Carregando sua conta</h1><p class="access-description" role="status">Buscando seus dados financeiros…</p>';
  }

  async function loadDashboard(user) {
    if (activeUser !== user) return;
    showLoading();
    try {
      const saved = await store.load(user.id);
      if (activeUser !== user) return;
      callbacks.onReady(user, store, saved);
      screen = 'dashboard';
      access.hidden = true;
    } catch {
      if (activeUser !== user) return;
      screen = 'load-error';
      panel.innerHTML = `<h1 tabindex="-1">Não foi possível carregar seus dados</h1>
        <p class="access-description">Verifique sua conexão e tente novamente.</p>
        <div class="access-actions">
          <button class="button primary" data-access="retry" type="button">Tentar novamente</button>
          <button class="access-link" data-access="exit" type="button">Sair da conta</button>
        </div><p id="access-status" class="access-status" role="status" hidden></p>`;
      panel.querySelector('h1').focus();
    }
  }

  function acceptSession(event, session) {
    clearTimeout(startupTimer);
    const user = session?.user;
    if (!user) {
      if (!activeUser && screen && screen !== 'startup-error') return;
      if (screen === 'startup-error' && event === 'INITIAL_SESSION' && refreshRetryAt) return;
      activeUser = null;
      callbacks.onClear();
      const rejectedLink = event === 'INITIAL_SESSION' && new URLSearchParams(location.search).has('error');
      showForm('login', { notice: rejectedLink ? 'Este link expirou ou já foi usado. Solicite um novo link.' : '', error: rejectedLink, focus: event !== 'INITIAL_SESSION' });
      return;
    }

    refreshRetryAt = 0;
    if (event === 'PASSWORD_RECOVERY') {
      callbacks.onClear();
      activeUser = user;
      showForm('reset', { focus: true });
      return;
    }

    if (activeUser?.id === user.id) return;
    callbacks.onClear();
    activeUser = user;
    showLoading();
    // The Auth callback runs under a lock. Load the data after it returns.
    setTimeout(() => loadDashboard(user), 0);
  }

  function failure(error) {
    if (error?.status >= 500 || error?.name === 'AuthRetryableFetchError') return serviceUnavailable;
    if (error?.code === 'email_not_confirmed') return 'Confirme seu e-mail antes de entrar.';
    if (error?.code === 'invalid_credentials') return 'E-mail ou senha incorretos.';
    if (error?.code === 'weak_password') return 'Escolha uma senha mais forte e tente novamente.';
    if (error?.code === 'same_password') return 'Escolha uma senha diferente da anterior.';
    if (error?.status === 429) return 'Muitas tentativas. Aguarde um pouco e tente novamente.';
    if (error?.code === 'email_address_not_authorized') return 'O envio para este e-mail ainda não está disponível.';
    return 'Não foi possível concluir. Tente novamente em instantes.';
  }

  async function signOut() {
    const { error } = await client.auth.signOut({ scope: 'local' });
    if (error) throw error;
  }

  function start(handlers) {
    callbacks = handlers;
    if (!globalThis.supabase) return showStartupError();
    if (!SaldoConfig.url || !SaldoConfig.publishableKey) {
      showForm('login', { notice: 'O acesso por conta ainda não foi configurado neste ambiente.', error: true });
      return;
    }
    client = globalThis.supabase.createClient(SaldoConfig.url, SaldoConfig.publishableKey, {
      auth: { flowType: 'pkce' },
      global: { fetch: fetchWithAuthTimeout }
    });
    store = createAccountStore(client);
    client.auth.onAuthStateChange(acceptSession);
  }

  panel.addEventListener('click', async event => {
    const action = event.target.closest('[data-access]')?.dataset.access;
    if (!action || pending) return;
    if (action === 'reveal') {
      const input = panel.querySelector('#access-password');
      const visible = input.type === 'password';
      input.type = visible ? 'text' : 'password';
      const toggle = panel.querySelector('[data-access="reveal"]');
      toggle.setAttribute('aria-label', visible ? 'Ocultar senha' : 'Mostrar senha');
      toggle.innerHTML = icon(visible ? 'eyeOff' : 'eye');
    } else if (action === 'reload') {
      location.reload();
    } else if (action === 'retry') {
      await loadDashboard(activeUser);
    } else if (action === 'exit') {
      try { await signOut(); } catch { message('Não foi possível sair. Tente novamente.', true); }
    } else {
      showForm(action, { email: panel.querySelector('[name="email"]')?.value, focus: true });
    }
  });

  panel.addEventListener('submit', async event => {
    event.preventDefault();
    if (pending) return;
    if (!client) {
      message('O serviço de login não está disponível neste ambiente.', true);
      return;
    }

    const form = event.target;
    const { email, password } = Object.fromEntries(new FormData(form));
    const credentials = { email: email?.trim().toLowerCase(), password };
    const submittingMode = screen;
    const user = activeUser;
    const redirectTo = new URL(location.href);
    redirectTo.search = redirectTo.hash = '';
    pending = true;
    form.setAttribute('aria-busy', 'true');
    form.querySelector('button[type="submit"]').disabled = true;
    message('');

    try {
      if (submittingMode === 'login') {
        const { error } = await client.auth.signInWithPassword(credentials);
        if (error) throw error;
      } else if (submittingMode === 'signup') {
        const { data, error } = await client.auth.signUp({ ...credentials, options: { emailRedirectTo: redirectTo.href } });
        if (error) throw error;
        if (!data.session && screen === submittingMode) showForm('login', { email, notice: 'Confira sua caixa de entrada para confirmar o cadastro.', focus: true });
      } else if (submittingMode === 'recovery') {
        const { error } = await client.auth.resetPasswordForEmail(credentials.email, { redirectTo: redirectTo.href });
        if (error) throw error;
        if (screen === submittingMode) showForm('login', { email, notice: 'Se houver uma conta com esse e-mail, você receberá o link de recuperação.', focus: true });
      } else if (submittingMode === 'reset') {
        const { error } = await client.auth.updateUser({ password });
        if (error) throw error;
        if (screen === submittingMode && user && activeUser === user) await loadDashboard(user);
      }
    } catch (error) {
      if (screen === submittingMode) message(failure(error), true);
    } finally {
      pending = false;
      form.removeAttribute('aria-busy');
      form.querySelector('button[type="submit"]').disabled = false;
    }
  });

  return { start, signOut };
})();
