import { h, add, clear, copyText } from './dom.js';
import { table } from './log.js';
import { classifySize, GEOMETRIES, compareSources } from '../engine/dump.js';
import { findPartitions, guessCalibration, fmtBytes, hex } from '../engine/mtd.js';
import { EXPECTED_FLASH_BYTES } from '../engine/v9.js';

/* global __WORKER_SRC__ */

export function renderDumps(root, shared) {
  const files = { A: null, B: null };
  const info = { A: h('div', { class: 'fileinfo' }), B: h('div', { class: 'fileinfo' }) };
  const geomSel = h('select', { 'aria-label': 'Geometría' },
    h('option', { value: 'auto' }, 'Automática según el tamaño'),
    h('option', { value: 'none' }, 'Solo datos (sin OOB)'),
    GEOMETRIES.map((g, i) => h('option', { value: String(i) }, `Con OOB: ${g.label}`)));
  const blockIn = h('input', { type: 'number', min: 1, value: 128, 'aria-label': 'Tamaño de bloque en KiB' });
  const partsTa = h('textarea', { rows: 6, spellcheck: 'false', class: 'log', placeholder: 'Tabla de particiones: líneas del kernel (0x…-0x… : "nombre") o mtdparts=…  Usá el botón de la pestaña Log para traerla.' });
  const calibIn = h('input', { type: 'text', placeholder: 'wifi', 'aria-label': 'Particiones de calibración' });
  const progress = h('progress', { max: 1, value: 0, hidden: true });
  const status = h('p', { class: 'hint', 'aria-live': 'polite' });
  const out = h('div', { class: 'results' });
  const runBtn = h('button', { class: 'btn primary', 'data-action': 'compare', onClick: run }, 'Verificar');

  shared.on('use-parts', () => {
    const t = shared.log && shared.log.partitions;
    if (!t) return;
    partsTa.value = t.parts.map((p) => `0x${p.offset.toString(16).padStart(12, '0')}-0x${(p.offset + p.size).toString(16).padStart(12, '0')} : "${p.name}"`).join('\n');
    calibIn.value = guessCalibration(t.parts).map((p) => p.name).join(', ');
    shared.go('dumps');
  });

  function picker(which) {
    const input = h('input', { type: 'file', 'data-file': which, onChange: (e) => { files[which] = e.target.files[0] || null; describe(which); } });
    return h('div', { class: 'card' }, h('h4', {}, which === 'A' ? 'Dump A (primera lectura)' : 'Dump B (segunda lectura, opcional)'), input, info[which]);
  }

  function describe(which) {
    const f = files[which];
    clear(info[which]);
    if (!f) return;
    const c = classifySize(f.size, EXPECTED_FLASH_BYTES);
    add(info[which], h('div', {}, h('code', {}, f.name), ` · ${fmtBytes(f.size)} (${f.size.toLocaleString('es')} bytes)`),
      h('div', { class: `note ${c.kind === 'desconocido' ? 'warn' : ''}` }, { datos: 'Parece un dump solo de datos.', 'datos+oob': 'Parece incluir el área OOB/spare.', desconocido: 'Tamaño no reconocido.' }[c.kind], ' ', c.notes.join(' ')));
  }

  function geometryFor(size) {
    const v = geomSel.value;
    if (v === 'none') return null;
    if (v !== 'auto') return GEOMETRIES[+v];
    return classifySize(size, EXPECTED_FLASH_BYTES).geometry;
  }

  async function run() {
    clear(out);
    if (!files.A) { status.textContent = 'Elegí al menos el dump A.'; return; }
    const table0 = partsTa.value.trim() ? findPartitions(partsTa.value, EXPECTED_FLASH_BYTES) : null;
    if (partsTa.value.trim() && !table0) add(out, h('div', { class: 'note warn' }, 'No se pudo leer la tabla de particiones: se verifica sin hashes por partición.'));
    const partitions = table0 ? table0.parts.filter((p) => p.offset != null) : [];
    const calibration = calibIn.value.split(',').map((s) => s.trim()).filter(Boolean);
    const geometry = geometryFor(files.A.size);
    if (files.B && geometryFor(files.B.size) !== geometry) add(out, h('div', { class: 'note warn' }, 'Los dos dumps no parecen tener el mismo formato (con y sin OOB). Se usa la geometría del dump A.'));
    const opts = { geometry, blockSize: Math.max(1, +blockIn.value || 128) * 1024, partitions, calibration };

    runBtn.disabled = true; progress.hidden = false; progress.value = 0; status.textContent = 'Calculando… los archivos no salen de tu computadora.';
    const t0 = performance.now();
    try {
      const result = await compute(files.A, files.B, opts, (p) => { progress.value = p; });
      status.textContent = `Listo en ${((performance.now() - t0) / 1000).toFixed(1)} s.`;
      shared.dumpResult = result;
      show(result, opts);
    } catch (err) {
      status.textContent = `Error: ${err.message}`;
    } finally { runBtn.disabled = false; progress.hidden = true; }
  }

  function show(r, opts) {
    const two = r.hashB != null;
    const calibParts = r.partitions.filter((p) => p.calib);
    const grave = calibParts.flatMap((p) => p.calibCheck.alerts);
    let verdict;
    if (!two) verdict = h('div', { class: 'verdict muted' }, 'Un solo dump: falta la segunda lectura para comparar.');
    else if (r.identical) verdict = h('div', { class: 'verdict ok' }, 'Los dos dumps son idénticos (mismo SHA-256).');
    else if (!r.sizeMismatch && r.blocks.length && r.blocks.every((b) => b.kind === 'posible-bitflip')) verdict = h('div', { class: 'verdict warn' }, `Difieren solo en ${r.diffBits} bit(s), repartidos en ${r.blocks.length} bloque(s): parecen bitflips de lectura. Conviene una tercera lectura para ver cuál se repite.`);
    else verdict = h('div', { class: 'verdict bad' }, r.sizeMismatch ? 'Los dumps tienen distinto tamaño.' : `Los dumps difieren en ${r.diffBytes.toLocaleString('es')} bytes.`);

    add(out, verdict);
    if (!calibParts.length) add(out, h('div', { class: 'note bad' }, 'No se indicó partición de calibración: no se pudo revisar la parte más delicada del backup.'));
    for (const a of grave) add(out, h('div', { class: 'note bad' }, a.msg));
    for (const p of calibParts) if (p.calibCheck.ok) add(out, h('div', { class: 'note ok' }, `"${p.name}": no está vacía${two ? ' y es idéntica en las dos lecturas' : ''}.`));
    if (r.sizeMismatch) add(out, h('div', { class: 'note warn' }, `A: ${r.sizeA.toLocaleString('es')} bytes · B: ${r.sizeB.toLocaleString('es')} bytes. Se compararon los primeros ${r.comparedBytes.toLocaleString('es')}.`));
    if (opts.geometry) add(out, h('p', { class: 'hint' }, `Formato con OOB (${opts.geometry.label}). Particiones y bloques se calculan sobre los datos; bytes distintos en el área OOB: ${r.oobDiffBytes.toLocaleString('es')}.`));

    add(out, h('h3', {}, 'SHA-256 del archivo completo'),
      hashRow('A', r.hashA), two ? hashRow('B', r.hashB) : null);

    if (r.partitions.length) {
      add(out, h('h3', {}, 'Por partición'), table(['Partición', 'Inicio', 'Tamaño', 'SHA-256 A', two ? 'Igual en B' : ''], r.partitions.map((p) => [
        h('span', {}, h('code', {}, p.name), p.calib ? h('span', { class: 'badge warn' }, 'calibración') : null),
        hex(p.offset), fmtBytes(p.size),
        p.hashA ? h('code', { class: 'hash', title: p.hashA }, p.hashA.slice(0, 16) + '…') : h('span', { class: 'muted' }, 'incompleta'),
        two ? (p.hashA && p.hashB ? (p.hashA === p.hashB ? h('span', { class: 'badge ok' }, 'sí') : h('span', { class: 'badge bad' }, `no · ${p.diffBytes} bytes`)) : '—') : '',
      ]), 'dump-parts'));
    }

    if (r.blocks.length) {
      const shown = r.blocks.slice(0, 200);
      add(out, h('h3', {}, `Bloques distintos (${r.blocks.length}${r.blocksTruncated ? '+' : ''})`),
        table(['Bloque', 'Offset', 'Primer byte distinto', 'Bytes', 'Bits', 'Lectura'], shown.map((b) => [
          b.index, hex(b.offset), hex(b.first), b.bytes, b.bits,
          b.kind === 'posible-bitflip' ? h('span', { class: 'badge warn' }, 'posible bitflip') : h('span', { class: 'badge bad' }, 'diferencia'),
        ]), 'blocks'),
        r.blocks.length > shown.length || r.blocksTruncated ? h('p', { class: 'hint' }, 'Lista recortada. El reporte JSON tiene todos los bloques registrados.') : null);
    }

    const report = { herramienta: 'zte-h3601p-lab', fecha: new Date().toISOString(), archivos: { A: files.A && files.A.name, B: files.B && files.B.name }, opciones: { ...opts, geometry: opts.geometry && opts.geometry.label }, resultado: r };
    add(out, h('div', { class: 'row' }, h('button', { class: 'btn', onClick: (e) => copyText(JSON.stringify(report, null, 2), e.target) }, 'Copiar reporte (JSON)')));
  }

  function hashRow(label, hash) {
    return h('div', { class: 'hashrow' }, h('span', { class: 'gid' }, label), h('code', { class: 'hash', 'data-hash': label }, hash), h('button', { class: 'btn small', onClick: (e) => copyText(hash, e.target) }, 'Copiar'));
  }

  add(root, 
    h('p', { class: 'lead' }, 'Verificá tus backups de la NAND. Todo se calcula en tu navegador; los archivos no se suben.'),
    h('div', { class: 'grid2' }, picker('A'), picker('B')),
    h('div', { class: 'card' },
      h('h4', {}, 'Opciones'),
      h('div', { class: 'form' },
        h('label', {}, 'Formato', geomSel),
        h('label', {}, 'Bloque (KiB)', blockIn),
        h('label', { class: 'wide' }, 'Particiones de calibración (separadas por coma)', calibIn),
        h('label', { class: 'wide' }, 'Tabla de particiones', partsTa))),
    h('div', { class: 'row' }, runBtn, progress),
    status,
    out,
  );
}

// Worker en un Blob para que funcione también como archivo único; si el navegador no lo permite,
// se calcula en el hilo principal (más lento para la interfaz, mismo resultado).
function compute(fileA, fileB, opts, onProgress) {
  let worker = null;
  try {
    if (typeof __WORKER_SRC__ === 'string' && typeof Worker !== 'undefined') {
      worker = new Worker(URL.createObjectURL(new Blob([__WORKER_SRC__], { type: 'text/javascript' })));
    }
  } catch { worker = null; }
  if (!worker) {
    const reader = (f) => async (off, len) => new Uint8Array(await f.slice(off, off + len).arrayBuffer());
    return compareSources({ ...opts, sizeA: fileA.size, sizeB: fileB ? fileB.size : null, readA: reader(fileA), readB: fileB ? reader(fileB) : null, onProgress });
  }
  return new Promise((resolve, reject) => {
    worker.onmessage = (e) => {
      const m = e.data;
      if (m.type === 'progress') onProgress(m.p);
      else { worker.terminate(); if (m.type === 'done') resolve(m.result); else reject(new Error(m.message)); }
    };
    worker.onerror = (e) => { worker.terminate(); reject(new Error(e.message || 'Falló el worker')); };
    worker.postMessage({ fileA, fileB, opts });
  });
}
