import { h } from './dom.js';
import { renderGates } from './gates.js';
import { renderLog } from './log.js';
import { renderDumps } from './dumps.js';
import { renderLimits } from './limits.js';

const TABS = [
  { id: 'gates', label: 'Gates', render: renderGates },
  { id: 'log', label: 'Log', render: renderLog },
  { id: 'dumps', label: 'Dumps', render: renderDumps },
  { id: 'limites', label: 'Límites', render: renderLimits },
];

// Estado compartido mínimo entre pestañas, con eventos simples
const listeners = {};
const shared = {
  log: null, dumpResult: null,
  on(ev, fn) { (listeners[ev] ||= []).push(fn); },
  emit(ev) { (listeners[ev] || []).forEach((fn) => fn()); },
  go: (id) => select(id),
};

const nav = h('nav', { class: 'tabs', role: 'tablist' });
const panels = {};
const app = h('div', { class: 'app' },
  h('header', { class: 'top' },
    h('div', {}, h('h1', {}, 'ZTE Lab ', h('span', { class: 'model' }, 'ZXHN H3601P')), h('p', { class: 'sub' }, 'JUMP LAB · instrumento para G0–G3: observar y verificar. No escribe ni flashea nada.')),
    h('div', { class: 'note warn compact' }, 'Perfil del hardware sin verificar: confirmalo con tu equipo.')),
  nav);

for (const t of TABS) {
  const btn = h('button', { role: 'tab', id: `tab-${t.id}`, 'aria-controls': `panel-${t.id}`, 'data-tab': t.id, onClick: () => select(t.id) }, t.label);
  nav.append(btn);
  const panel = h('section', { role: 'tabpanel', id: `panel-${t.id}`, 'aria-labelledby': `tab-${t.id}`, hidden: true });
  t.render(panel, shared);
  panels[t.id] = { btn, panel };
  app.append(panel);
}

function select(id) {
  for (const [k, { btn, panel }] of Object.entries(panels)) {
    const on = k === id;
    btn.setAttribute('aria-selected', String(on));
    panel.hidden = !on;
  }
  try { history.replaceState(null, '', `#${id}`); } catch { /* visor embebido */ }
  window.scrollTo(0, 0);
}

document.getElementById('root').replaceChildren(app);
const initial = (location.hash || '').slice(1);
select(panels[initial] ? initial : 'gates');
