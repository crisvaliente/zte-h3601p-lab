import { h, add, clear, store, copyText } from './dom.js';
import { GATES, mergeState, passWarnings } from '../engine/gates.js';

const KEY = 'zte-lab:gates:v1';

export function renderGates(root) {
  let state = mergeState(store.get(KEY));
  const save = () => { store.set(KEY, state); };

  const io = h('div', { class: 'io' });
  const list = h('div', { class: 'gates' });

  function draw() {
    clear(list);
    for (const g of GATES) {
      const s = state.gates[g.id];
      const doneSteps = s.steps.filter(Boolean).length;
      const card = h('section', { class: `card gate ${s.pass ? 'passed' : ''}`, 'data-gate': g.id },
        h('header', {},
          h('h3', {}, h('span', { class: 'gid' }, g.id), ' ', g.title),
          h('span', { class: `badge ${s.pass ? 'ok' : 'muted'}` }, s.pass ? `PASS · ${s.passDate}` : `${doneSteps}/${g.steps.length} pasos`),
        ),
        h('p', { class: 'goal' }, g.goal),
        h('h4', {}, 'Pasos'),
        h('ol', { class: 'checks' }, g.steps.map((t, i) => check(t, s.steps[i], (v) => { s.steps[i] = v; save(); draw(); }))),
        h('h4', {}, 'Criterios de PASS'),
        h('ul', { class: 'checks' }, g.criteria.map((t, i) => check(t, s.criteria[i], (v) => { s.criteria[i] = v; save(); draw(); }))),
        h('label', { class: 'lbl' }, 'Evidencia y notas (nombres de fotos, mediciones, hashes, fechas)'),
        notes(s),
        h('div', { class: 'row' },
          s.pass
            ? h('button', { class: 'btn', onClick: () => { s.pass = false; s.passDate = null; save(); draw(); } }, 'Quitar PASS')
            : h('button', {
              class: 'btn primary', 'data-action': 'pass',
              onClick: () => {
                const w = passWarnings(state, g.id);
                if (w.length && !confirm(`Vas a marcar ${g.id} como PASS.\n\n${w.join('\n')}\n\n¿Marcar igual?`)) return;
                s.pass = true; s.passDate = new Date().toISOString().slice(0, 10); save(); draw();
              },
            }, `Marcar ${g.id} como PASS`),
        ),
      );
      add(list, card);
    }
  }

  function check(text, value, onChange) {
    const id = 'c' + Math.random().toString(36).slice(2, 9);
    return h('li', {}, h('input', { type: 'checkbox', id, checked: value, onChange: (e) => onChange(e.target.checked) }), h('label', { for: id }, text));
  }

  function notes(s) {
    const ta = h('textarea', { rows: 3, class: 'notes', placeholder: 'Ej.: IMG_0412.jpg etiqueta, versión de hardware V9.0' });
    ta.value = s.notes;
    ta.addEventListener('input', () => { s.notes = ta.value; save(); });
    return ta;
  }

  const fileIn = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onChange: async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try { state = mergeState(JSON.parse(await f.text())); save(); draw(); } catch { alert('El archivo no es un registro válido.'); }
    e.target.value = '';
  } });
  add(io, 
    h('button', { class: 'btn', onClick: (e) => copyText(JSON.stringify(state, null, 2), e.target) }, 'Copiar registro (JSON)'),
    h('button', { class: 'btn', onClick: () => fileIn.click() }, 'Importar registro'),
    h('button', { class: 'btn ghost', onClick: () => { if (confirm('¿Borrar todo el registro de gates de este navegador?')) { state = mergeState(null); save(); draw(); } } }, 'Empezar de cero'),
    fileIn,
  );

  add(root, 
    h('p', { class: 'lead' }, 'El PASS lo marcás vos. La herramienta solo te recuerda los criterios; nunca decide que un gate pasó.'),
    io,
    h('p', { class: 'hint' }, 'El registro se guarda en este navegador, cuando el navegador lo permite. Exportalo para no perderlo.'),
    list,
  );
  draw();
}
