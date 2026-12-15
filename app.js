'use strict';

const M = SaldoModel;
const legacyStorageKey = 'saldo-financas.v1';
const legacyImportKey = 'saldo-financas.v1.imported';
let account;
let data;
const nav = [
  ['dashboard', 'Visão geral', 'grid'],
  ['lancamentos', 'Lançamentos', 'arrows'],
  ['orcamento', 'Orçamento e metas', 'target'],
  ['recorrentes', 'Recorrentes', 'repeat'],
  ['configuracoes', 'Configurações', 'settings']
];
const [currentYear, currentMonth] = M.today().split('-').map(Number);
let period = { year: currentYear, month: currentMonth };
let route;
let filters = { search: '', type: '', status: '', category: '' };
let activeForm;
let toastTimer;
let hideValues = false;
let sidebarCompact = false;
const searchKeys = /mac/i.test(navigator.platform) ? ['⌘', 'K'] : ['Ctrl', 'K'];


const icons = {
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m3 6 9 6 9-6"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 1 1 10 0v4"/>',
  eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12Z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="m2 2 20 20M9 4.5C17 2 23 12 23 12s-1 2-3 4M5 6C2 9 1 12 1 12s7 12 16 7M10 10a3 3 0 0 0 4 4"/>',
  bag: '<path d="M6 2h12l3 4v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6zM3 6h18m-5 4a4 4 0 0 1-8 0"/>',
  home: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM9 22V12h6v10"/>',
  coffee: '<path d="M17 8h2a4 4 0 0 1 0 8h-2M2 8h15v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4ZM6 1v3m4-3v3m4-3v3"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.4"/><rect x="14" y="3" width="7" height="7" rx="1.4"/><rect x="3" y="14" width="7" height="7" rx="1.4"/><rect x="14" y="14" width="7" height="7" rx="1.4"/>',
  arrows: '<path d="M7 3v16m-4-4 4 4 4-4m6 6V5m-4 4 4-4 4 4"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  repeat: '<path d="m17 2 4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4m14-1v2a3 3 0 0 1-3 3H3"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="m9.5 3-.7 2.2-2 .9-2.2-.9-2.1 3.6 1.6 1.6v2.8l-1.6 1.6 2.1 3.6 2.2-.9 2 .9.7 2.2h4.2l.7-2.2 2-.9 2.2.9 2.1-3.6-1.6-1.6v-2.8l1.6-1.6-2.1-3.6-2.2.9-2-.9-.7-2.2z"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  in: '<path d="M17 7 7 17M7 8v9h9"/>',
  out: '<path d="M7 17 17 7M8 7h9v9"/>',
  wallet: '<path d="M20 8V6a2 2 0 0 0-2-2H6a3 3 0 0 0 0 6h14a1 1 0 0 1 1 1v7a2 2 0 0 1-2 2H6a3 3 0 0 1-3-3V7m18 6h-5a2 2 0 0 0 0 4h5"/>',
  percent: '<path d="M5 19 19 5"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>',
  chart: '<path d="M3 3v18h18M8 16v-3m5 3V8m5 8V5"/>',
  pie: '<path d="M12 3v9h9A9 9 0 1 1 12 3Z"/><path d="M15 3.5V9h5.5A8 8 0 0 0 15 3.5Z"/>',
  alert: '<path d="M10.3 4 2.7 17a2 2 0 0 0 1.7 3h15.2a2 2 0 0 0 1.7-3L13.7 4a2 2 0 0 0-3.4 0ZM12 9v4m0 3h.01"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  search: '<circle cx="11" cy="11" r="6"/><path d="m16 16 4 4"/>',
  pencil: '<path d="m15 5 4 4M4 20l4-.7L20 7a1.4 1.4 0 0 0 0-2l-1-1a1.4 1.4 0 0 0-2 0L4.7 16 4 20Z"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  database: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  tag: '<path d="M3 12V5a2 2 0 0 1 2-2h7l8 8a2 2 0 0 1 0 3l-6 6a2 2 0 0 1-3 0zM8 8h.01"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',
  credit: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h4"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5"/>',
  logout: '<path d="M10 17l5-5-5-5m5 5H3m11-8h5a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-5"/>',
  sidebar: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16"/>'
};
const icon = (name, className = '') => `<svg class="icon ${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] ?? ''}</svg>`;
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const $ = selector => document.querySelector(selector);
const main = $('#main');
const dialog = $('#dialog');
const searchDialog = $('#panel-search');
const searchInput = $('#panel-search-input');
const searchResults = $('#panel-search-results');
const shell = $('.shell');
const skip = $('.skip');
const button = (label, symbol, attrs, style = '') => `<button type="button" class="button ${style}" ${attrs}>${symbol ? icon(symbol) : ''}<span>${label}</span></button>`;
const iconButton = (label, symbol, attrs) => `<button type="button" class="icon-button" aria-label="${label}" title="${label}" ${attrs}>${icon(symbol)}</button>`;
const options = (items, selected) => items.map(item => {
  const [value, label] = Array.isArray(item) ? item : [item, item];
  return `<option value="${esc(value)}"${String(value) === String(selected) ? ' selected' : ''}>${esc(label)}</option>`;
}).join('');
const empty = (heading, detail, symbol = 'list') => `<div class="empty"><span class="empty-icon">${icon(symbol)}</span><strong>${heading}</strong><p>${detail}</p></div>`;
const statusTag = (status, label = status) => `<span class="status ${status === 'Pago' ? 'paid' : status === 'Agendado' ? 'scheduled' : ''}">${esc(label)}</span>`;
const transactionTypeLabels = { Receita: 'Entrada', Despesa: 'Saída' };
const incomeStatusLabels = { Pago: 'Recebido', Agendado: 'A receber' };
const transactionStatusLabel = item => item.type === 'Receita' ? incomeStatusLabels[item.status] ?? item.status : item.status;
const currencyInputValue = amount => amount == null ? '' : (amount / 100).toFixed(2).replace('.', ',');
const money = M.money;
const brandMark = '<img src="marca.svg" alt="" width="41" height="26"><strong>Accounts</strong>';
const dashboardMoney = value => hideValues ? '••••••' : money(value);
const getRoute = () => nav.some(([id]) => id === location.hash.slice(1)) ? location.hash.slice(1) : 'dashboard';
const periodTransactions = (selected = period) => data.transactions.filter(item => M.matchesPeriod(item, selected));

function toast(message) {
  const target = $('#toast');
  clearTimeout(toastTimer);
  target.textContent = message;
  target.hidden = false;
  toastTimer = setTimeout(() => { target.hidden = true; }, 4500);
}
async function update(next, message, onSaved) {
  const current = account;
  if (!current || current.saving) return;
  const originForm = dialog.open ? dialog.querySelector('form') : null;
  const originIsOpen = () => originForm && dialog.open && dialog.contains(originForm);
  current.saving = true;
  try {
    current.version = await current.store.save(current.user.id, current.version, next);
  } catch (error) {
    if (account !== current) return;
    const feedback = error?.code === 'conflict'
      ? 'Os dados mudaram em outra aba ou dispositivo. Atualize o painel antes de tentar salvar de novo.'
      : 'Não foi possível salvar. Verifique sua conexão e tente novamente.';
    if (originIsOpen()) return feedback;
    toast(feedback);
    return;
  } finally {
    current.saving = false;
  }
  if (account !== current) return;
  data = next;
  onSaved?.();
  if (originIsOpen()) dialog.close();
  render();
  toast(message);
}
function go(page) {
  const hash = '#' + page;
  if (location.hash !== hash) history.pushState(null, '', hash);
  render(true);
}
function render(jump = false) {
  if (!account) return;
  const previousRoute = route;
  route = getRoute();
  shell.classList.toggle('sidebar-compact', sidebarCompact);
  const name = account.user.user_metadata?.full_name || account.user.email?.split('@')[0] || 'Minha conta';
  const initials = String(name).split(/[ ._-]+/).slice(0, 2).map(word => word[0]).join('').toUpperCase();
  const avatar = `<span class="avatar">${esc(initials)}</span>`;
  const navLink = ([id, label, symbol], title = label) => `<a href="#${id}" title="${label}" class="nav-link"${route === id ? ' aria-current="page"' : ''}>${icon(symbol)}<span>${title}</span></a>`;
  const searchAttrs = 'data-action="open-panel-search" aria-haspopup="dialog" aria-controls="panel-search" aria-keyshortcuts="Control+K Meta+K"';
  $('#sidebar').innerHTML = `
    <div class="sidebar-header">
      <a href="#dashboard" class="brand" aria-label="Accounts, visão geral">${brandMark}</a>
      ${iconButton(sidebarCompact ? 'Expandir menu lateral' : 'Recolher menu lateral', 'sidebar',
        `data-action="sidebar-toggle" aria-expanded="${!sidebarCompact}" aria-controls="sidebar-nav"`)}
    </div>
    <button class="sidebar-search" type="button" ${searchAttrs} aria-label="Buscar no Accounts">
      ${icon('search')}<span>Buscar</span><kbd>${searchKeys.join(' ')}</kbd>
    </button>
    <nav id="sidebar-nav" aria-label="Navegação principal">${nav.slice(0, 4).map(item => navLink(item)).join('')}</nav>
    <div class="sidebar-bottom">
      ${sidebarGoal()}
      ${navLink(nav[4])}
      <div class="profile">
        <a href="#configuracoes" title="${esc(account.user.email)}" aria-label="Minha conta">
          ${avatar}<span><strong>${esc(name)}</strong><small>Conta pessoal</small></span>
        </a>
        ${iconButton('Sair', 'logout', 'data-action="signout"')}
      </div>
    </div>`;
  $('#topbar').innerHTML = `<a class="brand" href="#dashboard">${brandMark}</a>
    ${iconButton('Buscar no Accounts', 'search', searchAttrs)}
    <button class="profile-menu" data-action="mobile" aria-label="Minha conta" aria-haspopup="dialog">${avatar}</button>`;
  $('.bottom-nav').innerHTML = `${navLink(nav[0], 'Início')}${navLink(nav[1], 'Extrato')}${navLink(nav[2], 'Metas')}
    <button class="nav-link" data-action="mobile" aria-haspopup="dialog" ${['recorrentes', 'configuracoes'].includes(route) ? 'aria-current="true"' : ''}>${icon('settings')}<span>Mais</span></button>`;
  const screens = { dashboard, lancamentos, orcamento, recorrentes, configuracoes };
  main.innerHTML = screens[route]();
  if (jump || (previousRoute && previousRoute !== route)) {
    window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
  }
}
function periodYears() {
  const years = new Set([...Array.from({ length: 15 }, (_, i) => currentYear - 8 + i), period.year,
    ...data.transactions.map(item => Number(item.date.slice(0, 4))),
    ...data.recurring.map(item => Number(item.start.slice(0, 4)))]);
  return [...years].sort((a, b) => b - a);
}
function periodControl() {
  return `<details class="period-control">
    <summary class="button period-button">${icon('calendar')}<span>${M.periodLabel(period)}</span>${icon('down', 'chevron')}</summary>
    <div class="period-menu">
      <label>Ano<select data-period="year">${options(periodYears(), period.year)}</select></label>
      <label>Mês<select data-period="month">${options([[0, 'Ano todo'], ...M.months.map((month, i) => [i + 1, month])], period.month)}</select></label>
      ${button('Aplicar período', '', 'data-action="period-apply"', 'primary')}
    </div>
  </details>`;
}
function heading(title, description, actions = '') {
  return `<div class="page-heading"><div><h1>${title}</h1><p>${description}</p></div>${actions ? `<div class="heading-actions">${actions}</div>` : ''}</div>`;
}
function panelHeading(title, description, action = '') {
  return `<div class="panel-heading"><div><h2>${title}</h2>${description ? `<p>${description}</p>` : ''}</div>${action}</div>`;
}
function curve(points) {
  let path = 'M ' + points[0].join(' ');
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i];
    const [prevX, prevY] = points[i - 1];
    const mid = (prevX + x) / 2;
    path += ` C ${mid} ${prevY} ${mid} ${y} ${x} ${y}`;
  }
  return path;
}

function accessChart() {
  const heights = [.22, .34, .28, .46, .55, .48, .68, .61, .8, .92];
  const series = Array.from({ length: 32 }, (_, j) => curve(heights.map((v, i) => [
    Math.round((i - .45) * 125), (960 - 900 * v + j * (13 + 5 * Math.cos(i * 1.1 + j * .04))).toFixed(1)
  ])));
  $('.access-chart').innerHTML = `<svg viewBox="0 0 1000 1000" preserveAspectRatio="none">
    <defs><linearGradient id="waves" x1="0" x2="0" y1="0" y2="1">
      <stop stop-color="currentColor" stop-opacity=".16"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/>
    </linearGradient></defs>
    <path d="${series[0]} L1100 1050 H-100 Z" fill="url(#waves)"/>
    ${series.map((d, i) => `<path d="${d}" fill="none" stroke="currentColor" vector-effect="non-scaling-stroke" stroke-width="${i ? 1 : 2.5}" opacity="${i ? (1 - i / 32) * .39 : 1}"/>`).join('')}
  </svg>`;
}
accessChart();

function balanceChange(balance) {
  const previous = period.month === 1 ? { year: period.year - 1, month: 12 } :
    period.month ? { ...period, month: period.month - 1 } : { year: period.year - 1, month: 0 };
  const before = M.totals(periodTransactions(previous)).balance;
  if (hideValues || !before || before === balance) return '';
  const delta = (balance - before) / Math.abs(before) * 100;
  const label = previous.month ? M.months[previous.month - 1].toLowerCase() : previous.year;
  return `<span class="delta ${delta > 0 ? 'positive' : 'negative'}">${icon(delta > 0 ? 'out' : 'in')}${M.percent(Math.abs(delta))}</span><small>vs. ${label}</small>`;
}

function yearChart() {
  const series = M.months.map((_, i) => M.totals(periodTransactions({ year: period.year, month: i + 1 })));
  const values = series.map(item => item.balance);
  const low = Math.min(...values);
  const high = Math.max(...values);
  const range = Math.max(high - low, 400);
  const power = 10 ** Math.floor(Math.log10(range / 4));
  const step = [1, 2, 2.5, 5, 10].map(n => n * power).find(n => n >= range / 4);
  const min = Math.floor(low / step) * step;
  const max = Math.max(Math.ceil(high / step) * step, min + 4 * step);
  const points = values.map((v, i) => [i * 100, (max - v) / (max - min) * 100]);
  const compact = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 });
  const ticks = Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => {
    const v = (max - i * step) / 100;
    return `<span>${compact.format(v)}</span>`;
  });
  const plot = hideValues ? '' : `<svg class="balance-curve" viewBox="0 0 1100 100" preserveAspectRatio="none" aria-hidden="true">
    <defs><linearGradient id="balance-fill" x1="0" x2="0" y1="0" y2="1">
      <stop stop-color="currentColor" stop-opacity=".24"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/>
    </linearGradient></defs>
    <path d="${curve(points)} L1100 100 H0 Z" fill="url(#balance-fill)"/>
    <path d="${curve(points)}" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
  </svg>`;
  return `<div class="year-plot" aria-label="Saldo mensal de ${period.year}">
    <div class="plot-lines" aria-hidden="true">${hideValues ? '' : ticks.join('')}</div>${plot}
    <div class="chart-columns">${series.map((item, i) => {
      const selected = period.month === i + 1;
      const info = hideValues ? '' : ` · Saldo ${money(item.balance)} · Entradas ${money(item.income)} · Saídas ${money(item.expense)}`;
      return `<button type="button" class="chart-month" data-action="select-month" data-month="${i + 1}" aria-pressed="${selected}" aria-label="${M.months[i]}${info}">
        ${hideValues ? '' : `<span class="plot-marker" style="top:${points[i][1]}%"></span>
          <span class="month-tooltip" aria-hidden="true"><strong>${M.months[i]}</strong>Saldo ${money(item.balance)}<span>Entradas ${money(item.income)}</span><span>Saídas ${money(item.expense)}</span></span>`}
        <span class="month-label">${M.shortMonths[i]}</span>
      </button>`;
    }).join('')}</div>
  </div>`;
}

function donutChart(records, amount) {
  const slices = M.breakdown(records);
  let current = 0;
  const segments = slices.map(item => {
    const start = current;
    const size = item.amount / amount * 100;
    current += size;
    const gap = slices.length === 1 ? 0 : Math.min(.37, size / 5);
    return `transparent ${start}% ${start + gap}%, ${item.color} ${start + gap}% ${current - gap}%, transparent ${current - gap}% ${current}%`;
  });
  return `<section class="panel categories-panel">
    <h2>Gastos por categoria</h2>
    ${amount ? `<div class="donut" style="--segments:${hideValues ? 'var(--border-strong), var(--border-strong)' : segments.join(',')}" role="img" aria-label="Total de saídas ${dashboardMoney(amount)}">
      <div class="donut-center"><span>Total de saídas</span><strong>${dashboardMoney(amount).replace(/,00$/, '')}</strong></div>
      </div><ul class="category-legend" aria-label="Categorias de despesa" tabindex="0">${slices.map(item => `<li title="${hideValues ? '' : M.percent(item.amount / amount * 100)}"><span><i class="dot" style="--dot:${item.color}"></i>${esc(item.name)}</span><strong>${dashboardMoney(item.amount)}</strong></li>`).join('')}</ul>` :
      empty('Sem despesas pagas', 'As categorias aparecem quando você registra um pagamento.', 'pie')}
  </section>`;
}

function budgetItems(records) {
  const factor = period.month ? 1 : 12;
  const expenses = new Map(M.breakdown(records).map(item => [item.name, item.amount]));
  return data.budgets.map(item => {
    const limit = item.amount * factor;
    const spent = expenses.get(item.category) ?? 0;
    return { ...item, limit, spent, pct: limit ? spent / limit * 100 : 0 };
  }).sort((a, b) => b.pct - a.pct);
}
function budgetLine(item) {
  const tone = item.pct > 100 ? 'negative' : item.pct >= 85 ? 'warning' : 'positive';
  return `<div class="budget-line ${tone}"><div class="budget-label"><strong>${esc(item.category)}</strong><span><b>${money(item.spent)}</b> / ${money(item.limit)}</span></div>
    <div class="progress" role="progressbar" aria-label="Orçamento de ${esc(item.category)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(Math.min(100, item.pct))}" aria-valuetext="${M.percent(item.pct)} consumido"><span style="--progress:${Math.min(100, item.pct)}%"></span></div>
  </div>`;
}
function goalSummary(balance) {
  if (!data.goal) return empty('Defina sua meta de poupança', 'Escolha quanto você quer guardar por mês.', 'target');
  const target = data.goal.amount * (period.month ? 1 : 12);
  const rate = balance / target * 100;
  return `<div class="goal-summary">
    <div class="goal-copy"><span class="goal-icon ${rate >= 100 ? 'positive' : ''}">${icon(rate >= 100 ? 'check' : 'target')}</span><div><strong>${rate >= 100 ? 'Meta de poupança atingida' : 'Meta de poupança'}</strong><small>${money(Math.max(0, balance))} de ${money(target)} guardados</small></div><b>${M.percent(Math.max(0, rate))}</b></div>
    <div class="progress" role="progressbar" aria-label="Meta de poupança" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(Math.max(0, Math.min(100, rate)))}"><span style="--progress:${Math.max(0, Math.min(100, rate))}%"></span></div>
  </div>`;
}
function sidebarGoal() {
  const target = data.goal?.amount * (period.month ? 1 : 12);
  const saved = Math.max(0, M.totals(periodTransactions()).balance);
  const pct = target ? saved / target * 100 : 0;
  return `<a class="goal-card" href="#orcamento">
    <strong>${icon('target')}Minha meta${icon('chevron')}</strong>
    ${target ? `<small>Poupança ${period.month ? 'mensal' : 'anual'}</small>
      <div><b>${dashboardMoney(saved).replace(/,00$/, '')}</b><span>${hideValues ? '' : M.percent(pct)}</span></div>
      <div class="progress"><span style="--progress:${hideValues ? 0 : Math.min(100, pct)}%"></span></div>`
      : '<small>Definir meta de poupança</small>'}
  </a>`;
}

function recentPanel(records) {
  const latest = [...records].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
  const today = M.today();
  const yesterday = new Date(today);
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  const rows = latest.map(item => {
    const income = item.type === 'Receita';
    const symbol = income ? 'in' : /café/i.test(item.description) ? 'coffee' :
      /moradia/i.test(item.category) ? 'home' : /alimenta|compras/i.test(item.category) ? 'bag' : 'credit';
    const date = item.date === today ? 'Hoje' : item.date === yesterday.toISOString().slice(0, 10) ? 'Ontem' :
      item.date.slice(-2) + ' ' + M.shortMonths[Number(item.date.slice(5, 7)) - 1].toLowerCase();
    return `<li><button type="button" data-action="edit-transaction" data-id="${esc(item.id)}">
      <span class="transaction-icon ${income ? 'positive' : ''}">${icon(symbol)}</span>
      <span class="recent-title"><strong>${esc(item.description)}</strong>
        <small><span>${date} · </span>${esc(item.category)}</small></span>
      <time datetime="${esc(item.date)}">${date}</time>
      <span class="recent-amount ${income ? 'positive' : ''}">${hideValues ? '' : income ? '+ ' : '− '}${dashboardMoney(item.amount)}
        ${item.status === 'Agendado' ? '<small class="warning">Agendado</small>' : ''}</span>${icon('chevron')}
    </button></li>`;
  });
  return `<section class="panel recent-panel">
    ${panelHeading('Lançamentos recentes', '', `<a class="all-link" href="#lancamentos">Ver todos${icon('chevron')}</a>`)}
    ${rows.length ? `<ul class="recent-list">${rows.join('')}</ul>` : empty('Sem lançamentos no período', 'Use Nova entrada ou Nova saída para começar.')}
  </section>`;
}

function transactionActions() {
  return `<div class="transaction-actions" role="group" aria-label="Registrar lançamento">
    ${button('Nova entrada', 'in', 'data-action="new-transaction" data-type="Receita"', 'primary')}
    ${button('Nova saída', 'out', 'data-action="new-transaction" data-type="Despesa"')}
  </div>`;
}
function dashboard() {
  const records = periodTransactions();
  const { income, expense, balance, rate } = M.totals(records);
  const warnings = budgetItems(records).filter(item => item.pct > 100).length;
  const indicator = (label, value, symbol) => `<div class="summary-line">
    <span>${icon(symbol)}${label}</span><strong>${dashboardMoney(value)}</strong></div>`;
  const hint = rate == null ? 'Sem entradas recebidas neste período.' : rate < 0 ?
    'As saídas superaram as entradas.' : `Você guardou ${money(Math.round(rate * 100)).replace(/,00$/, '')} a cada R$ 100 recebidos.`;
  return `<div class="overview">
    <div class="overview-header">
      <h1>Visão geral</h1>
      ${periodControl()}${transactionActions()}
    </div>
    <section class="panel balance-panel">
      <div class="balance-title">
        <h2>Saldo do ${period.month ? 'mês' : 'ano'}</h2>
        ${iconButton(hideValues ? 'Mostrar valores' : 'Ocultar valores', hideValues ? 'eyeOff' : 'eye', 'data-action="visibility"')}
        <select aria-label="Ano do gráfico" class="chart-year">${options(periodYears(), period.year)}</select>
      </div>
      <div class="balance-total"><strong>${dashboardMoney(balance)}</strong>${balanceChange(balance)}</div>
      ${yearChart()}
    </section>
    <section class="panel overview-summary">
      <h2>Resumo do ${period.month ? 'mês' : 'ano'}</h2>
      <div class="summary-lines">${indicator('Entradas', income, 'in')}${indicator('Saídas', expense, 'out')}</div>
      <div class="saving-rate">
        <div>Taxa de poupança<strong class="${rate < 0 ? 'negative' : 'positive'}">${hideValues || rate == null ? '—' : M.percent(rate)}</strong></div>
        <div class="progress"><span style="--progress:${hideValues ? 0 : Math.max(0, Math.min(100, rate))}%"></span></div>
        <p>${hideValues ? 'Valores ocultos' : hint}</p>
      </div>
    </section>
    ${recentPanel(records)}${donutChart(records, expense)}
    ${warnings ? `<a href="#orcamento" class="notice warning">${icon('alert')}${warnings === 1 ? '1 categoria acima do limite' : warnings + ' categorias acima do limite'} · Ver orçamento</a>` : ''}
  </div>`;
}

function lancamentos() {
  const records = periodTransactions();
  const { income, expense, balance } = M.totals(records);
  const scheduled = records.filter(item => item.status === 'Agendado');
  const scheduledExpenses = scheduled.filter(item => item.type === 'Despesa').reduce((sum, item) => sum + item.amount, 0);
  const projected = balance + scheduled.reduce((sum, item) => sum + item.amount * (item.type === 'Receita' ? 1 : -1), 0);
  return heading('Lançamentos', 'Acompanhe o dinheiro que entrou e saiu no período selecionado.',
    periodControl() + transactionActions()) +
    `<div class="four summary-grid">
      <div class="panel mini-summary"><span>Entradas recebidas</span><strong class="positive">${money(income)}</strong></div>
      <div class="panel mini-summary"><span>Saídas pagas</span><strong>${money(expense)}</strong></div>
      <div class="panel mini-summary"><span>Saídas agendadas</span><strong class="warning">${money(scheduledExpenses)}</strong></div>
      <div class="panel mini-summary"><span>Saldo projetado</span><strong class="${projected < 0 ? 'negative' : 'positive'}">${money(projected)}</strong></div>
      </div>
      <section class="panel table-panel">
        ${panelHeading('Extrato', M.periodLabel(period))}
        <div class="filters">
          <label class="search-field">${icon('search')}<input type="search" placeholder="Buscar lançamento…" aria-label="Buscar lançamento" data-filter="search" value="${esc(filters.search)}"></label>
          <select aria-label="Filtrar por tipo" data-filter="type">${options([['', 'Todos os tipos'], ...Object.entries(transactionTypeLabels)], filters.type)}</select>
          <select aria-label="Filtrar por status" data-filter="status">${options([['', 'Todos os status'], ['Pago', 'Confirmados'], ['Agendado', 'Agendados']], filters.status)}</select>
          <select aria-label="Filtrar por categoria" data-filter="category">${options([['', 'Todas as categorias'], ...data.settings.categories], filters.category)}</select>
        </div>
        <div id="transaction-results">${transactionTable(records)}</div>
      </section>`;
}
function transactionTable(records = periodTransactions()) {
  const query = filters.search.trim().toLocaleLowerCase('pt-BR');
  const selected = records.filter(item => (!filters.type || filters.type === item.type) &&
    (!filters.status || filters.status === item.status) && (!filters.category || filters.category === item.category) &&
    [item.description, item.category, item.subcategory, item.account, item.method].join(' ').toLocaleLowerCase('pt-BR').includes(query))
    .sort((a, b) => b.date.localeCompare(a.date));
  if (!selected.length) return empty('Nenhum lançamento encontrado', records.length ? 'Ajuste os filtros para ver outros resultados.' : 'Altere o período ou registre um lançamento.');
  return `<div class="table-scroll" role="region" aria-label="Tabela de lançamentos" tabindex="0"><table>
    <thead><tr><th>Data</th><th>Descrição</th><th>Categoria</th><th>Tipo</th><th>Método / Conta</th><th>Status</th><th class="right">Valor</th><th class="right">Ações</th></tr></thead>
    <tbody>${selected.map(item => {
      const attrs = `data-id="${esc(item.id)}"`;
      return `<tr>
      <td class="nowrap">${M.dateLabel(item.date)}</td><td><strong>${esc(item.description)}</strong></td>
      <td>${esc(item.category)}${item.subcategory ? '<small>' + esc(item.subcategory) + '</small>' : ''}</td>
      <td><span class="${item.type === 'Receita' ? 'positive' : ''}">${esc(transactionTypeLabels[item.type] ?? item.type)}</span></td>
      <td>${esc(item.method)}<small>${esc(item.account)}</small></td><td>${statusTag(item.status, transactionStatusLabel(item))}</td>
      <td class="right nowrap amount ${item.type === 'Receita' ? 'positive' : ''}">${item.type === 'Receita' ? '+' : '−'}${money(item.amount)}</td>
      <td><div class="row-actions">
        ${item.status === 'Agendado' ? iconButton(item.type === 'Receita' ? 'Marcar como recebido' : 'Marcar como pago', 'check', `data-action="pay" ${attrs}`) : ''}
        ${iconButton('Editar lançamento', 'pencil', `data-action="edit-transaction" ${attrs}`)}
        ${iconButton('Excluir lançamento', 'trash', `data-action="delete" data-list="transactions" ${attrs}`)}
      </div></td></tr>`;
    }).join('')}</tbody></table></div>
    <div class="table-footer">${selected.length} ${selected.length === 1 ? 'lançamento' : 'lançamentos'}</div>`;
}
function orcamento() {
  const records = periodTransactions();
  const budgets = budgetItems(records);
  const totalLimits = budgets.reduce((sum, item) => sum + item.limit, 0);
  const totalSpent = budgets.reduce((sum, item) => sum + item.spent, 0);
  const warnings = budgets.filter(item => item.pct > 100).length;
  return heading('Orçamento e metas', 'Defina limites mensais e acompanhe quanto já gastou em cada categoria.', periodControl() +
    button('Definir limite', 'plus', 'data-action="edit-budget"', 'primary')) +
    `<div class="three summary-grid">
      <div class="panel mini-summary"><span>Limites do período</span><strong>${money(totalLimits)}</strong></div>
      <div class="panel mini-summary"><span>Gasto em categorias com limite</span><strong>${money(totalSpent)}</strong></div>
      <div class="panel mini-summary"><span>Categorias acima do limite</span><strong class="${warnings ? 'negative' : 'positive'}">${warnings}</strong></div>
    </div>
    <div class="split-grid">
      <section class="panel">${panelHeading('Limites por categoria', period.month ? 'Despesas pagas no mês selecionado' : 'A visão anual usa 12 meses de orçamento.')}
        ${budgets.length ? `<div class="budget-detail">${budgets.map(item => `<div class="budget-item">
          ${budgetLine(item)}<span class="budget-pct ${item.pct > 100 ? 'negative' : item.pct >= 85 ? 'warning' : ''}">${M.percent(item.pct)}</span>
          <div class="row-actions">${iconButton('Editar limite', 'pencil', `data-action="edit-budget" data-id="${esc(item.id)}"`)}${iconButton('Excluir limite', 'trash', `data-action="delete" data-list="budgets" data-id="${esc(item.id)}"`)}</div></div>`).join('')}</div>` :
          empty('Nenhum limite definido', 'Escolha uma categoria e defina seu teto mensal.', 'target')}
      </section>
      <section class="panel goal-panel">${panelHeading('Meta de poupança', 'Progresso com base no saldo do período')}
        ${goalSummary(M.totals(records).balance)}
        <div class="goal-actions">${button(data.goal ? 'Editar meta' : 'Definir meta', data.goal ? 'pencil' : 'plus', 'data-action="edit-goal"')}
        ${data.goal ? iconButton('Excluir meta', 'trash', 'data-action="delete" data-list="goal"') : ''}</div>
      </section>
    </div>`;
}
function recurringEntries(record) {
  return (period.month ? [period.month] : M.months.map((_, i) => i + 1))
    .map(month => M.occurrence(record, { year: period.year, month })).filter(Boolean);
}
function recorrentes() {
  const rows = data.recurring.map(record => ({ record, dates: recurringEntries(record) }));
  const total = rows.reduce((sum, { record, dates }) => sum + record.amount * dates.length, 0);
  const pending = rows.reduce((count, { record, dates }) => count + dates.filter(due => !data.transactions.some(item => item.recurringId === record.id && item.occurrenceKey === due.key)).length, 0);
  return heading('Recorrentes e assinaturas', 'Acompanhe contas fixas, assinaturas e compras parceladas.', periodControl() +
    button('Nova recorrência', 'plus', 'data-action="edit-recurring"', 'primary')) +
    `<div class="three summary-grid">
      <div class="panel mini-summary"><span>Recorrências cadastradas</span><strong>${data.recurring.length}</strong></div>
      <div class="panel mini-summary"><span>Valor previsto no período</span><strong>${money(total)}</strong></div>
      <div class="panel mini-summary"><span>Ocorrências a lançar</span><strong>${pending}</strong></div>
    </div>
    <section class="panel table-panel">
      ${panelHeading('Contas e parcelas', 'Gere os pagamentos do período como lançamentos agendados.',
        data.recurring.length ? button('Gerar agendamentos', 'calendar', 'data-action="generate" ' + (pending ? '' : 'disabled')) : '')}
      ${rows.length ? `<div class="table-scroll" role="region" aria-label="Tabela de recorrências" tabindex="0"><table>
      <thead><tr><th>Descrição</th><th>Categoria</th><th>Frequência</th><th>Vencimento</th><th>No extrato</th><th class="right">Valor unitário</th><th class="right">Ações</th></tr></thead>
      <tbody>${rows.map(({ record, dates }) => {
        const entries = dates.map(due => data.transactions.find(item => item.recurringId === record.id && item.occurrenceKey === due.key));
        const found = entries.filter(Boolean).length;
        const status = period.month ? dates.length ? entries[0]?.status ?? 'A lançar' : 'Fora do período' : dates.length ? found + ' de ' + dates.length : 'Fora do período';
        const dateText = period.month ? dates[0] ? M.dateLabel(dates[0].date) : '—' : 'Dia ' + record.day;
        let frequency = record.kind;
        if (record.kind === 'Parcelada') {
          const number = dates.length > 1 ? dates[0].number + '–' + dates.at(-1).number : dates[0]?.number;
          frequency = number == null ? record.total + ' parcelas' : 'Parcela ' + number + '/' + record.total;
        }
        return `<tr><td><strong>${esc(record.description)}</strong><small>${esc(record.method)} · ${esc(record.account)}</small></td>
        <td>${esc(record.category)}</td><td>${frequency}</td><td class="nowrap">${dateText}</td><td>${statusTag(status)}</td><td class="right nowrap amount">${money(record.amount)}</td>
        <td><div class="row-actions">${iconButton('Editar recorrência', 'pencil', `data-action="edit-recurring" data-id="${esc(record.id)}"`)}${iconButton('Excluir recorrência', 'trash', `data-action="delete" data-list="recurring" data-id="${esc(record.id)}"`)}</div></td></tr>`;
      }).join('')}</tbody></table></div>` :
      empty('Nenhuma recorrência cadastrada', 'Adicione uma conta fixa ou uma compra parcelada.', 'repeat')}
    </section>`;
}
const lists = [
  ['categories', 'Categorias', 'Categoria', 'tag'],
  ['subcategories', 'Subcategorias', 'Subcategoria', 'layers'],
  ['accounts', 'Contas e bancos', 'Conta', 'wallet'],
  ['methods', 'Formas de pagamento', 'Forma de pagamento', 'credit']
];
const settingLinks = {
  categories: [['transactions', 'category'], ['budgets', 'category'], ['recurring', 'category']],
  subcategories: [['transactions', 'subcategory']],
  accounts: [['transactions', 'account'], ['recurring', 'account']],
  methods: [['transactions', 'method'], ['recurring', 'method']]
};
function configuracoes() {
  return heading('Configurações', 'Personalize as opções dos formulários da sua conta.') +
    `<div class="settings-grid">${lists.map(([key, label, singular, symbol]) => `<section class="panel setting-panel">
      ${panelHeading(label, '', button('Adicionar', 'plus', `data-action="edit-setting" data-list="${key}"`))}
      <div class="settings-list">${data.settings[key].length ? data.settings[key].map(item => `<div class="setting-row"><span>${icon(symbol)}${esc(item)}</span>
        <div class="row-actions">${iconButton('Editar ' + singular.toLowerCase(), 'pencil', `data-action="edit-setting" data-list="${key}" data-id="${esc(item)}"`)}${iconButton('Excluir ' + singular.toLowerCase(), 'trash', `data-action="delete-setting" data-list="${key}" data-id="${esc(item)}"`)}</div></div>`).join('') :
      '<p class="muted">Nenhuma opção cadastrada.</p>'}</div>
      </section>`).join('')}</div>
      <section class="panel storage-panel">${panelHeading('Minha conta', 'Seus lançamentos e ajustes ficam salvos na sua conta.')}
      ${account.version === null && legacyData() ? button('Importar dados deste navegador', 'database', 'data-action="import-legacy"') : ''}</section>`;
}

function legacyData() {
  try {
    if (localStorage.getItem(legacyImportKey)) return null;
    const previous = JSON.parse(localStorage.getItem(legacyStorageKey));
    if (!previous) return null;
    const saved = M.removeDemoData(previous);
    const defaults = M.initialData();
    const settings = Object.keys(defaults.settings);
    if (!settings.every(key => Array.isArray(saved.settings?.[key]))) return null;
    const changedSettings = settings.some(key => JSON.stringify(saved.settings[key]) !== JSON.stringify(defaults.settings[key]));
    return saved.transactions.length || saved.budgets.length || saved.recurring.length || saved.goal || changedSettings ? saved : null;
  } catch {
    return null;
  }
}

function importLegacy() {
  const saved = account.version === null && legacyData();
  if (!saved) return;
  openDialog({
    title: 'Importar dados do navegador?',
    description: 'Os lançamentos e ajustes deste navegador serão copiados para a conta ' + esc(account.user.email) + '. Continue se estes dados forem seus.',
    submitLabel: 'Importar dados',
    submit: () => update(saved, 'Dados importados para a sua conta.', () => {
      try { localStorage.setItem(legacyImportKey, 'true'); } catch { /* The original data stays in the browser. */ }
    })
  });
}

function field(label, name, value = '', opts = {}) {
  const { type = 'text', required = true, placeholder = '', extra = '', wide = false } = opts;
  return `<label class="${wide ? 'span-two' : ''}">${label}<input type="${type}" name="${name}" value="${esc(value)}"${required ? ' required' : ''} placeholder="${esc(placeholder)}" ${extra}></label>`;
}
function selectField(label, name, items, value, required = true) {
  return `<label>${label}<select name="${name}"${required ? ' required' : ''}>${options(items, value)}</select></label>`;
}
function amountField(value, label = 'Valor (R$)') {
  return field(label, 'amount', currencyInputValue(value), { placeholder: '0,00', extra: 'inputmode="decimal" maxlength="18"' });
}
function openDialog({ title, description = '', body = '', submitLabel = 'Salvar', submit, danger = false, transaction = false }) {
  dialog.className = transaction ? 'transaction-dialog' : '';
  activeForm = submit;
  dialog.innerHTML = `<form>
    <div class="modal-header"><div><h2 id="dialog-title">${title}</h2>${description ? `<p>${description}</p>` : ''}</div>${iconButton('Fechar', 'close', 'data-action="close"')}</div>
    ${body ? `<div class="form-grid">${body}</div>` : ''}
    <p class="form-error" role="alert" hidden></p>
    <div class="modal-footer">${button('Cancelar', '', 'data-action="close"')}<button type="submit" class="button ${danger ? 'danger' : 'primary'}">${transaction ? icon('check') : ''}<span>${submitLabel}</span></button></div>
  </form>`;
  if (!dialog.open) dialog.showModal();
  const firstField = dialog.querySelector('input:not([type="hidden"], [type="radio"]), select') ?? dialog.querySelector('.modal-footer [data-action="close"]');
  firstField?.focus();
}
function chooseFormDate() {
  const now = M.today();
  if (M.matchesPeriod({ date: now }, period)) return now;
  return M.periodKey(period.year, period.month || 1) + '-01';
}
function transactionForm(item, type = item?.type ?? 'Despesa') {
  const { categories, subcategories, methods, accounts } = data.settings;
  if (!categories.length || !methods.length || !accounts.length) {
    openDialog({ title: 'Complete as configurações', description: 'Cadastre pelo menos uma categoria, uma forma de pagamento e uma conta antes de lançar.', submitLabel: 'Ir para configurações', submit: () => { dialog.close(); go('configuracoes'); } });
    return;
  }
  const isIncome = type === 'Receita';
  const category = item?.category ?? (isIncome && categories.includes('Salário') ? 'Salário' : categories[0]);
  const typeChoice = (value, symbol) => `<label>
    <input type="radio" name="type" value="${value}" ${type === value ? 'checked' : ''}>
    <span>${icon(symbol)}${transactionTypeLabels[value]}</span></label>`;
  const select = (label, name, list, symbol) => `<label>
    <span>${label}</span><span class="select-input">${icon(symbol)}
      <select required name="${name}">${options(list, name === 'category' ? category : item?.[name])}</select>
    </span></label>`;

  openDialog({
    title: item ? 'Editar lançamento' : 'Novo lançamento',
    transaction: true,
    body: `<div class="type-switch span-two" role="radiogroup" aria-label="Tipo de lançamento">
        ${typeChoice('Receita', 'in')}${typeChoice('Despesa', 'out')}
      </div>
      <label class="amount-input span-two"><span></span>
        <span><b>R$</b><input name="amount" required inputmode="decimal" maxlength="18" placeholder="0,00" value="${currencyInputValue(item?.amount)}"></span>
      </label>
      ${field('Descrição', 'description', item?.description, { wide: true, extra: 'maxlength="120"' })}
      ${select('Categoria', 'category', categories, 'tag')}
      ${field('Data', 'date', item?.date ?? chooseFormDate(), { type: 'date', extra: 'min="1900-01-01" max="9999-12-31"' })}
      ${select('Conta', 'account', accounts, 'wallet')}
      ${select('Pagamento', 'method', methods, 'credit')}
      <details class="span-two optional-category" ${item?.subcategory ? 'open' : ''}>
        <summary>${icon('plus')}Adicionar subcategoria</summary>
        ${selectField('Subcategoria (opcional)', 'subcategory', [['', 'Sem subcategoria'], ...subcategories], item?.subcategory, false)}
      </details>
      <label class="payment-switch span-two">
        <span><strong></strong><small></small></span>
        <input type="checkbox" role="switch" name="status" value="Pago" ${item?.status === 'Agendado' ? '' : 'checked'}>
      </label>`,
    submit(values) {
      const amount = M.toCents(values.amount);
      if (!values.description.trim() || !amount) return 'Digite uma descrição e um valor maior que zero.';
      const nextItem = { ...item, ...values, status: values.status || 'Agendado', id: item?.id ?? M.uid(), description: values.description.trim(), amount };
      const transactions = item ? data.transactions.map(t => t.id === item.id ? nextItem : t) : [...data.transactions, nextItem];
      const label = transactionTypeLabels[nextItem.type];
      const message = item ? 'Lançamento atualizado.' : label + (nextItem.status === 'Pago' ? ' registrada.' : ' agendada.');
      return update({ ...data, transactions }, message, () => {
        if (!M.matchesPeriod(nextItem, period)) {
          const [year, month] = nextItem.date.split('-').map(Number);
          period = { year, month };
        }
      });
    }
  });
  const form = dialog.querySelector('form');
  const fields = form.elements;
  const refresh = () => {
    const income = fields.type.value === 'Receita';
    const action = income ? 'entrada' : 'saída';
    const month = M.months[Number(fields.date.value.slice(5, 7)) - 1];
    form.querySelector('.amount-input > span').textContent = 'Valor da ' + action;
    fields.description.placeholder = income ? 'Ex.: Salário do mês' : 'Ex.: Mercado da semana';
    fields.account.closest('label').firstElementChild.textContent = income ? 'Conta de destino' : 'Cartão ou conta';
    fields.method.closest('label').firstElementChild.textContent = income ? 'Recebimento' : 'Pagamento';
    form.querySelector('.payment-switch strong').textContent = income ? 'Já recebi este valor' : 'Já paguei esta despesa';
    form.querySelector('.payment-switch small').textContent = fields.status.checked
      ? 'Incluído no saldo' + (month ? ' de ' + month.toLowerCase() : '') + '.'
      : 'Agendado. Não altera o saldo atual.';
    form.querySelector('[type=submit] span').textContent = item ? 'Salvar alterações' : 'Salvar ' + action;
  };
  form.addEventListener('change', event => {
    if (event.target.name === 'type' && !item) {
      if (fields.type.value === 'Receita' && fields.category.value === categories[0] && categories.includes('Salário')) fields.category.value = 'Salário';
      else if (fields.type.value === 'Despesa' && fields.category.value === 'Salário') fields.category.value = categories[0];
    }
    refresh();
  });
  refresh();
}

function budgetForm(item) {
  const categories = data.settings.categories.filter(category => category === item?.category || !data.budgets.some(budget => budget.category === category));
  if (!categories.length) {
    openDialog({ title: 'Sem categorias disponíveis', description: 'Adicione uma categoria em configurações ou edite um limite existente.', submitLabel: 'Ir para configurações', submit: () => { dialog.close(); go('configuracoes'); } });
    return;
  }
  openDialog({
    title: item ? 'Editar limite mensal' : 'Definir limite mensal',
    body: selectField('Categoria', 'category', categories, item?.category) + amountField(item?.amount, 'Limite mensal (R$)'),
    submit(values) {
      const amount = M.toCents(values.amount);
      if (!amount) return 'Digite um limite mensal maior que zero.';
      const budget = { id: item?.id ?? M.uid(), category: values.category, amount };
      const budgets = item ? data.budgets.map(entry => entry.id === item.id ? budget : entry) : [...data.budgets, budget];
      return update({ ...data, budgets }, 'Limite mensal salvo.');
    }
  });
}
function goalForm() {
  openDialog({
    title: 'Meta mensal de poupança', description: 'Defina quanto você pretende guardar por mês.',
    body: amountField(data.goal?.amount, 'Valor da meta (R$)'),
    submit(values) {
      const amount = M.toCents(values.amount);
      if (!amount) return 'Digite um valor maior que zero.';
      return update({ ...data, goal: { amount } }, 'Meta salva.');
    }
  });
}
function recurringForm(item) {
  const { categories, methods, accounts } = data.settings;
  if (!categories.length || !methods.length || !accounts.length) {
    openDialog({ title: 'Complete as configurações', description: 'Cadastre uma categoria, uma forma de pagamento e uma conta.', submitLabel: 'Ir para configurações', submit: () => { dialog.close(); go('configuracoes'); } });
    return;
  }
  openDialog({
    title: item ? 'Editar recorrência' : 'Nova recorrência',
    description: 'Cadastre uma conta mensal ou uma compra parcelada.',
    body: field('Descrição', 'description', item?.description, { placeholder: 'Ex.: Internet residencial', wide: true, extra: 'maxlength="100"' }) +
      selectField('Frequência', 'kind', ['Mensal', 'Parcelada'], item?.kind) +
      selectField('Categoria', 'category', categories, item?.category) +
      field('Mês inicial', 'start', item?.start ?? chooseFormDate().slice(0, 7), { type: 'month', extra: 'min="1900-01" max="9999-12"' }) +
      field('Dia do vencimento', 'day', item?.day ?? 10, { type: 'number', extra: 'min="1" max="31" step="1"' }) +
      selectField('Forma de pagamento', 'method', methods, item?.method) +
      selectField('Cartão ou conta', 'account', accounts, item?.account) +
      amountField(item?.amount, 'Valor por pagamento (R$)') +
      `<div class="installment-fields span-two"${item?.kind === 'Parcelada' ? '' : ' hidden'}>
        ${field('Parcela no mês inicial', 'first', item?.first ?? 1, { type: 'number', extra: 'min="1" max="600" step="1"' })}
        ${field('Total de parcelas', 'total', item?.kind === 'Parcelada' ? item.total : 2, { type: 'number', extra: 'min="1" max="600" step="1"' })}
      </div>`,
    submit(values) {
      const amount = M.toCents(values.amount);
      const first = values.kind === 'Parcelada' ? Number(values.first) : 1;
      const total = values.kind === 'Parcelada' ? Number(values.total) : 1;
      if (!amount || !values.description.trim()) return 'Digite uma descrição e um valor maior que zero.';
      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(values.start)) return 'Informe o mês inicial no formato AAAA-MM.';
      if (first > total) return 'A parcela inicial precisa ser menor ou igual ao total de parcelas.';
      const record = { ...values, id: item?.id ?? M.uid(), description: values.description.trim(), day: Number(values.day), amount, first, total };
      const recurring = item ? data.recurring.map(entry => entry.id === item.id ? record : entry) : [...data.recurring, record];
      return update({ ...data, recurring }, item ? 'Recorrência atualizada.' : 'Recorrência cadastrada.');
    }
  });
  syncInstallments();
}
function syncInstallments() {
  const group = dialog.querySelector('.installment-fields');
  if (!group) return;
  const visible = dialog.querySelector('[name="kind"]').value === 'Parcelada';
  group.hidden = !visible;
  group.querySelectorAll('input').forEach(input => { input.disabled = !visible; });
}
function settingForm(key, previous) {
  const [, , singular] = lists.find(([id]) => id === key);
  openDialog({
    title: (previous ? 'Editar · ' : 'Adicionar · ') + singular,
    body: field('Nome', 'name', previous, { wide: true, extra: 'maxlength="50"' }),
    submit(values) {
      const name = values.name.trim();
      if (!name) return 'Digite um nome.';
      if (data.settings[key].some(value => value !== previous && value.toLocaleLowerCase('pt-BR') === name.toLocaleLowerCase('pt-BR'))) return 'Já existe uma opção com esse nome.';
      const items = previous ? data.settings[key].map(value => value === previous ? name : value) : [...data.settings[key], name];
      const next = { ...data, settings: { ...data.settings, [key]: items } };
      if (previous) {
        for (const [list, fieldName] of settingLinks[key]) {
          next[list] = data[list].map(item => item[fieldName] === previous ? { ...item, [fieldName]: name } : item);
        }
      }
      return update(next, 'Configuração salva.', () => {
        if (key === 'categories' && filters.category === previous) filters.category = name;
      });
    }
  });
}
function confirmDelete(list, id) {
  const item = list === 'goal' ? data.goal : data[list].find(entry => entry.id === id);
  if (!item) return;
  const descriptions = {
    transactions: 'Excluir “' + item.description + '” do extrato?',
    budgets: 'Remover o limite de “' + item.category + '”?',
    recurring: 'Excluir “' + item.description + '”? Os agendamentos já criados ficam no extrato.',
    goal: 'Remover a meta de poupança?'
  };
  openDialog({ title: 'Confirmar exclusão', description: esc(descriptions[list]), submitLabel: 'Excluir', danger: true,
    submit: () => update({ ...data, [list]: list === 'goal' ? null : data[list].filter(entry => entry.id !== id) }, 'Registro excluído.') });
}
function deleteSetting(key, value) {
  if (settingLinks[key].some(([list, fieldName]) => data[list].some(item => item[fieldName] === value))) {
    toast('Esta opção está em uso. Atualize os registros relacionados para poder excluí-la.');
    return;
  }
  openDialog({ title: 'Excluir opção', description: 'Remover “' + esc(value) + '” das configurações?', submitLabel: 'Excluir', danger: true,
    submit: () => update({ ...data, settings: { ...data.settings, [key]: data.settings[key].filter(item => item !== value) } }, 'Opção excluída.', () => {
      if (key === 'categories' && filters.category === value) filters.category = '';
    }) });
}
function generate() {
  const transactions = [...data.transactions];
  for (const record of data.recurring) {
    for (const date of recurringEntries(record)) {
      const item = M.schedule(record, { year: period.year, month: Number(date.key.slice(-2)) }, transactions);
      if (item) transactions.push(item);
    }
  }
  const count = transactions.length - data.transactions.length;
  if (count) update({ ...data, transactions }, count === 1 ? '1 lançamento agendado.' : count + ' lançamentos agendados.');
  else toast('Todos os pagamentos do período já estão no extrato.');
}

const normalizeSearch = value => value.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/\p{Diacritic}/gu, '');

function renderSearchResults() {
  const terms = normalizeSearch(searchInput.value.trim()).split(/\s+/).filter(Boolean);
  const matches = value => {
    const text = normalizeSearch(value);
    return terms.every(term => text.includes(term));
  };
  const pages = nav.filter(([, label]) => matches(label));
  const transactions = terms.length ? data.transactions
    .filter(item => matches(`${item.description} ${item.category} ${item.type} ${transactionTypeLabels[item.type] ?? ''}`))
    .sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6) : [];
  const section = (heading, rows) => rows ? `<section class="quick-search-group"><h3>${heading}</h3>${rows}</section>` : '';
  searchResults.innerHTML = section('Páginas', pages.map(([id, label, symbol]) => `
    <button type="button" class="quick-search-result" data-search-page="${id}">${icon(symbol)}<span>${label}</span>${icon('chevron')}</button>`).join('')) +
    section('Lançamentos', transactions.map(item => `
    <button type="button" class="quick-search-result" data-search-transaction="${esc(item.id)}">
      ${icon(item.type === 'Receita' ? 'in' : 'out')}
      <span><strong>${esc(item.description)}</strong><small>${esc(item.category)} · ${M.dateLabel(item.date)}</small></span>
      <span class="quick-search-amount">${dashboardMoney(item.amount)}</span>
    </button>`).join(''));

  const count = pages.length + transactions.length;
  $('#panel-search-status').textContent = count === 1 ? '1 resultado exibido.' : `${count} resultados exibidos.`;
  if (!count) searchResults.innerHTML = '<p class="quick-search-empty">Nenhum resultado encontrado.</p>';
}

function openPanelSearch() {
  if (searchDialog.open || dialog.open) return;
  searchInput.value = '';
  renderSearchResults();
  searchDialog.showModal();
  searchInput.focus();
}

function openSearchResult(result) {
  searchDialog.close();
  if (result.dataset.searchPage) {
    go(result.dataset.searchPage);
    return;
  }
  const item = data.transactions.find(transaction => transaction.id === result.dataset.searchTransaction);
  if (!item) return;
  const [year, month] = item.date.split('-').map(Number);
  period = { year, month };
  if (route === 'lancamentos') render(true);
  else go('lancamentos');
  transactionForm(item);
}

searchInput.addEventListener('input', renderSearchResults);
searchDialog.addEventListener('click', event => {
  if (event.target.closest('.quick-search-close')) searchDialog.close();
  const result = event.target.closest('.quick-search-result');
  if (result) openSearchResult(result);
});
searchDialog.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    event.preventDefault();
    event.stopPropagation();
    searchDialog.close();
    return;
  }
  const results = [...searchResults.querySelectorAll('.quick-search-result')];
  if (event.key === 'Enter' && event.target === searchInput && results.length) {
    event.preventDefault();
    openSearchResult(results[0]);
  }
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
  const focusable = [searchInput, ...results];
  const current = focusable.indexOf(event.target);
  if (current < 0 || !results.length) return;
  event.preventDefault();
  const direction = event.key === 'ArrowDown' ? 1 : -1;
  focusable[(current + direction + focusable.length) % focusable.length].focus();
});

document.addEventListener('click', async event => {
  if (!account) return;
  const link = event.target.closest('a[href^="#"]:not(.skip)');
  if (link && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
    event.preventDefault();
    if (dialog.open) dialog.close();
    go(link.hash.slice(1));
    return;
  }
  const target = event.target.closest('[data-action]');
  if (!target) {
    if (!event.target.closest('.period-control')) document.querySelector('.period-control[open]')?.removeAttribute('open');
    return;
  }
  const { action, id, list } = target.dataset;
  const find = key => data[key].find(item => item.id === id);
  switch (action) {
    case 'open-panel-search': openPanelSearch(); break;
    case 'sidebar-toggle':
      sidebarCompact = !sidebarCompact;
      render();
      $('#sidebar [data-action="sidebar-toggle"]').focus();
      break;
    case 'signout':
      target.disabled = true;
      try { await SaldoAuth.signOut(); } catch { if (account) toast('Não foi possível sair. Tente novamente.'); }
      target.disabled = false;
      break;
    case 'mobile':
      dialog.className = 'account-menu';
      dialog.innerHTML = `<div class="modal-header"><h2 id="dialog-title">Minha conta</h2>${iconButton('Fechar', 'close', 'data-action="close"')}</div>
        <p>${esc(account.user.email)}</p>
        ${nav.slice(3).map(([key, label, symbol]) => `<a class="nav-link" href="#${key}">${icon(symbol)}${label}</a>`).join('')}
        ${button('Sair', 'logout', 'data-action="signout"')}`;
      dialog.showModal();
      break;
    case 'visibility':
      hideValues = !hideValues;
      render();
      $('[data-action="visibility"]').focus({ preventScroll: true });
      break;
    case 'period-apply':
      period = { year: Number($('[data-period="year"]').value), month: Number($('[data-period="month"]').value) };
      render();
      $('.period-control summary').focus();
      break;
    case 'select-month':
      period = { ...period, month: Number(target.dataset.month) };
      render();
      $(`[data-month="${period.month}"]`).focus();
      break;
    case 'new-transaction':
      transactionForm(undefined, target.dataset.type);
      break;
    case 'edit-transaction': transactionForm(find('transactions')); break;
    case 'edit-budget': budgetForm(find('budgets')); break;
    case 'edit-goal': goalForm(); break;
    case 'edit-recurring': recurringForm(find('recurring')); break;
    case 'edit-setting': settingForm(list, id); break;
    case 'delete-setting': deleteSetting(list, id); break;
    case 'delete': confirmDelete(list, id); break;
    case 'generate': generate(); break;
    case 'close': if (!account.saving) dialog.close(); break;
    case 'import-legacy': importLegacy(); break;
    case 'pay': {
      const item = find('transactions');
      if (!item) break;
      const transactions = data.transactions.map(item => item.id === id ? { ...item, status: 'Pago' } : item);
      update({ ...data, transactions }, item.type === 'Receita' ? 'Entrada marcada como recebida.' : 'Lançamento marcado como pago.');
      break;
    }
  }
});
document.addEventListener('input', event => {
  if (event.target.dataset.filter !== 'search') return;
  filters.search = event.target.value;
  $('#transaction-results').innerHTML = transactionTable();
});
document.addEventListener('change', event => {
  if (event.target.matches('.chart-year')) {
    period = { ...period, year: Number(event.target.value) };
    render();
    $('.chart-year').focus();
  }
  const key = event.target.dataset.filter;
  if (key && key !== 'search') {
    filters[key] = event.target.value;
    $('#transaction-results').innerHTML = transactionTable();
  }
  if (event.target.name === 'kind') syncInstallments();
});
document.addEventListener('keydown', event => {
  if (account && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' && !dialog.open) {
    event.preventDefault();
    openPanelSearch();
    return;
  }
  if (event.key === 'Escape' && !searchDialog.open && !dialog.open) {
    const selector = $('.period-control[open]');
    if (selector) {
      selector.removeAttribute('open');
      selector.querySelector('summary').focus();
    }
  }
});
dialog.addEventListener('cancel', event => {
  if (account?.saving) event.preventDefault();
});
dialog.addEventListener('submit', async event => {
  event.preventDefault();
  if (!account || account.saving) return;
  const form = event.target;
  const status = form.querySelector('.form-error');
  const submit = form.querySelector('button[type="submit"]');
  submit.disabled = true;
  form.setAttribute('aria-busy', 'true');
  try {
    const feedback = await activeForm(Object.fromEntries(new FormData(form)));
    status.hidden = typeof feedback !== 'string';
    status.textContent = typeof feedback === 'string' ? feedback : '';
  } finally {
    submit.disabled = false;
    form.removeAttribute('aria-busy');
  }
});
window.addEventListener('popstate', () => render(true));
SaldoAuth.start({
  onReady(user, store, saved) {
    data = saved ? M.removeDemoData(saved.payload) : M.initialData();
    account = { user, store, version: saved?.version ?? null, saving: false };
    shell.hidden = skip.hidden = false;
    render(true);
  },
  onClear() {
    if (account && location.hash) history.replaceState(null, '', location.pathname + location.search);
    account = data = activeForm = route = undefined;
    period = { year: currentYear, month: currentMonth };
    filters = { search: '', type: '', status: '', category: '' };
    hideValues = false;
    shell.hidden = skip.hidden = true;
    if (searchDialog.open) searchDialog.close();
    searchInput.value = '';
    searchResults.replaceChildren();
    $('#panel-search-status').textContent = '';
    if (dialog.open) dialog.close();
    for (const element of [main, dialog, $('#sidebar'), $('#topbar'), $('.bottom-nav'), $('#toast')]) element.replaceChildren();
    $('#toast').hidden = true;
    clearTimeout(toastTimer);
  }
});
