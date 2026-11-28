import { h, add, clear, copyText, statusBadge } from './dom.js';
import { parseBootLog, compareWithExpected } from '../engine/bootlog.js';
import { redact } from '../engine/redact.js';
import { guessCalibration, fmtBytes, hex } from '../engine/mtd.js';
import { SOURCES } from '../engine/v9.js';
import SAMPLE from '../../data/log_sintetico_v9.txt';

const SOURCE_IDS = Object.keys(SOURCES);

export function renderLog(root, shared) {
  const ta = h('textarea', { class: 'log', rows: 12, spellcheck: 'false', placeholder: 'Pegá acá la salida de la UART, tal cual sale.', 'aria-label': 'Log de arranque' });
  const out = h('div', { class: 'results', 'aria-live': 'polite' });
  const fileIn = h('input', { type: 'file', accept: '.txt,.log,text/plain', hidden: true, onChange: async (e) => {
    const f = e.target.files[0]; if (!f) return; ta.value = await f.text(); e.target.value = ''; analyze();
  } });

  function analyze() {
    clear(out);
    const raw = ta.value;
    const r = parseBootLog(raw);
    const cmp = compareWithExpected(r);
    shared.log = r;
    shared.emit('log');

    if (/LOG SINTÉTICO/.test(raw)) add(out, h('div', { class: 'note warn' }, 'Este es el log sintético de ejemplo: los resultados no dicen nada sobre tu equipo.'));
    for (const w of r.warnings) add(out, h('div', { class: 'note warn' }, w));

    add(out, h('h3', {}, 'Perfil esperado'),
      h('p', { class: 'hint' }, 'Ningún valor esperado está verificado. "Coincide" quiere decir que el log dice lo mismo que la fuente, no que la fuente sea correcta.'),
      table(['Campo', 'Esperado', 'Encontrado en el log', 'Estado', 'Fuentes'], cmp.map((c) => [
        c.label,
        h('span', {}, c.expected, c.alternatives.length ? h('div', { class: 'alt' }, 'Alternativa vista: ', c.alternatives.join(', ')) : null),
        c.found ? h('span', {}, h('code', {}, c.found.value), h('div', { class: 'ev' }, `línea ${c.found.evidence.line}: `, h('code', {}, c.found.evidence.text))) : '—',
        statusBadge(c.status),
        h('span', {}, c.sources.map((s, i) => [i ? ', ' : '', h('a', { href: SOURCES[s].url, target: '_blank', rel: 'noopener', title: SOURCES[s].note }, `[${SOURCE_IDS.indexOf(s) + 1}]`)])),
      ]), 'cmp'));

    if (r.fields.bootloader || r.fields.kernel) {
      add(out, h('p', {}, r.fields.bootloader ? ['Bootloader: ', h('code', {}, r.fields.bootloader.value), ' '] : null, r.fields.kernel ? ['· Kernel: ', h('code', {}, r.fields.kernel.value)] : null));
    }

    add(out, h('h3', {}, 'Tabla de particiones'));
    if (!r.partitions) add(out, h('p', { class: 'muted' }, 'No encontrada.'));
    else {
      const calib = new Set(guessCalibration(r.partitions.parts).map((p) => p.name));
      add(out, 
        h('p', { class: 'hint' }, `Formato: ${r.partitions.format}. ${r.partitions.parts.length} particiones.`),
        table(['Nombre', 'Inicio', 'Fin', 'Tamaño', ''], r.partitions.parts.map((p) => [
          h('code', {}, p.name), hex(p.offset), p.offset != null ? hex(p.offset + p.size) : '¿?', fmtBytes(p.size),
          calib.has(p.name) ? h('span', { class: 'badge warn' }, 'posible calibración') : '',
        ]), 'parts'),
        calib.size ? null : h('div', { class: 'note bad' }, 'No se reconoció ninguna partición de calibración Wi-Fi por su nombre. Identificala a mano antes del backup.'),
        r.partitionIssues.map((i) => h('div', { class: `note ${i.level === 'warn' ? 'warn' : ''}` }, i.msg)),
        h('button', { class: 'btn primary', 'data-action': 'use-parts', onClick: () => { shared.emit('use-parts'); } }, 'Usar esta tabla en Dumps'),
      );
    }

    if (r.badBlocks.length) {
      add(out, h('h3', {}, `Bloques malos informados (${r.badBlocks.length})`),
        h('ul', { class: 'lines' }, r.badBlocks.map((b) => h('li', {}, `línea ${b.line}: `, h('code', {}, b.text)))));
    }
    if (r.errors.length) {
      add(out, h('h3', {}, `Errores y avisos en el log (${r.errors.length})`),
        h('ul', { class: 'lines' }, r.errors.slice(0, 40).map((e) => h('li', {}, `línea ${e.line}: `, h('code', {}, e.text)))),
        r.errors.length > 40 ? h('p', { class: 'hint' }, `Y ${r.errors.length - 40} más.`) : null);
    }

    // Ocultar identificadores
    const red = redact(raw);
    add(out, h('h3', {}, 'Copia para compartir'),
      h('p', { class: 'hint' }, `Se ocultaron ${red.counts.mac} MAC, ${red.counts.clave} claves o números de serie (en total) y ${red.counts.ip} IP públicas. Es un filtro de buena fe: revisalo antes de publicar.`),
      h('div', { class: 'row' }, h('button', { class: 'btn', 'data-action': 'copy-redacted', onClick: (e) => copyText(red.text, e.target) }, 'Copiar log sin identificadores')),
      h('details', {}, h('summary', {}, 'Ver la copia'), h('pre', { class: 'redacted' }, red.text)));

    add(out, h('h3', {}, 'Fuentes'), h('ol', { class: 'sources' }, Object.values(SOURCES).map((s) => h('li', {}, h('a', { href: s.url, target: '_blank', rel: 'noopener' }, s.title), ' — ', s.note))));
  }

  add(root, 
    h('p', { class: 'lead' }, 'Pegá el log de la UART. Se analiza en tu navegador; no se envía a ningún lado.'),
    ta,
    h('div', { class: 'row' },
      h('button', { class: 'btn primary', 'data-action': 'analyze', onClick: analyze }, 'Analizar'),
      h('button', { class: 'btn', onClick: () => fileIn.click() }, 'Abrir archivo'),
      h('button', { class: 'btn ghost', 'data-action': 'sample', onClick: () => { ta.value = SAMPLE; analyze(); } }, 'Cargar log sintético de ejemplo'),
      fileIn),
    out,
  );
}

function table(head, rows, name) {
  return h('div', { class: 'tablewrap' }, h('table', { 'data-table': name },
    h('thead', {}, h('tr', {}, head.map((x) => h('th', {}, x)))),
    h('tbody', {}, rows.map((r) => h('tr', {}, r.map((c) => h('td', {}, c)))))));
}
export { table };
