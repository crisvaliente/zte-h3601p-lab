// Comparación de dumps de la NAND, por bloques y en streaming: se alimenta con trozos
// de los dos archivos a la vez y nunca necesita tenerlos completos en memoria.

import { Sha256 } from './sha256.js';

/** Geometrías de NAND frecuentes (datos + área OOB/spare por página). */
export const GEOMETRIES = [
  { pageSize: 2048, oobSize: 128, pagesPerBlock: 64, label: '2048 + 128 (W25N02KV según datasheet, a confirmar)' },
  { pageSize: 2048, oobSize: 64, pagesPerBlock: 64, label: '2048 + 64' },
  { pageSize: 4096, oobSize: 256, pagesPerBlock: 64, label: '4096 + 256' },
  { pageSize: 4096, oobSize: 128, pagesPerBlock: 64, label: '4096 + 128' },
];

const isPow2 = (n) => n > 0 && (n & (n - 1)) === 0;

/**
 * Intenta deducir si un dump trae solo datos o datos + OOB a partir de su tamaño.
 * Devuelve { kind: 'datos' | 'datos+oob' | 'desconocido', geometry, dataSize, notes[] }.
 */
export function classifySize(bytes, expectedDataBytes = null) {
  const notes = [];
  if (expectedDataBytes && bytes === expectedDataBytes) {
    return { kind: 'datos', geometry: null, dataSize: bytes, notes: ['El tamaño coincide con la flash esperada sin área OOB.'] };
  }
  for (const g of GEOMETRIES) {
    const raw = g.pageSize + g.oobSize;
    if (bytes % raw !== 0) continue;
    const pages = bytes / raw;
    const dataSize = pages * g.pageSize;
    if (isPow2(pages) && (!expectedDataBytes || dataSize === expectedDataBytes)) {
      return { kind: 'datos+oob', geometry: g, dataSize, notes: [`Encaja con páginas de ${g.label}: ${pages} páginas, ${dataSize} bytes de datos.`] };
    }
  }
  if (isPow2(bytes)) {
    if (expectedDataBytes && bytes !== expectedDataBytes) notes.push(`Es potencia de 2 pero no coincide con el tamaño esperado (${expectedDataBytes} bytes): ¿dump parcial de una partición?`);
    return { kind: 'datos', geometry: null, dataSize: bytes, notes };
  }
  notes.push('El tamaño no encaja con datos solos ni con ninguna geometría conocida. Puede ser un dump cortado.');
  return { kind: 'desconocido', geometry: null, dataSize: null, notes };
}

const POP = new Uint8Array(256);
for (let i = 0; i < 256; i++) POP[i] = (i & 1) + POP[i >> 1];

/**
 * Comparador en streaming.
 * opts: { blockSize (bytes de datos por bloque, p.ej. 131072), geometry (o null si son datos solos),
 *         partitions: [{name, offset, size}] en offsets de DATOS, calibration: [nombres],
 *         maxBlocks: tope de bloques distintos a listar }
 * Si `b` es null se analiza un solo dump (hash, particiones, calibración).
 */
export class DumpComparer {
  constructor(opts = {}) {
    this.blockSize = opts.blockSize || 128 * 1024;
    this.g = opts.geometry || null;
    this.maxBlocks = opts.maxBlocks ?? 2000;
    this.two = opts.two !== false;
    this.raw = 0; // bytes crudos procesados
    this.data = 0; // bytes de datos procesados (sin OOB)
    this.hashA = new Sha256();
    this.hashB = this.two ? new Sha256() : null;
    this.diffBytes = 0;
    this.diffBits = 0;
    this.oobDiffBytes = 0;
    this.blocks = new Map(); // índice de bloque → { bytes, bits, first }
    this.blocksTruncated = false;
    const calibNames = new Set((opts.calibration || []).map((n) => n.toLowerCase()));
    this.parts = (opts.partitions || [])
      .filter((p) => p.offset != null && p.size != null && p.size > 0)
      .map((p) => ({
        name: p.name, offset: p.offset, size: p.size,
        calib: calibNames.has(p.name.toLowerCase()),
        hA: new Sha256(), hB: this.two ? new Sha256() : null,
        seen: 0, ffA: 0, zeroA: 0, ffB: 0, zeroB: 0, diff: 0,
      }))
      .sort((x, y) => x.offset - y.offset);
  }

  /** Alimenta trozos crudos de igual longitud (o solo `a` en modo un dump). */
  feed(a, b = null) {
    if (this.two && (!b || b.length !== a.length)) throw new Error('feed: los trozos deben tener el mismo tamaño');
    let i = 0;
    while (i < a.length) {
      // ¿estamos en área de datos o de OOB?
      let inData = true, segEnd = a.length;
      if (this.g) {
        const raw = this.g.pageSize + this.g.oobSize;
        const posInPage = this.raw % raw;
        inData = posInPage < this.g.pageSize;
        const boundary = inData ? this.g.pageSize - posInPage : raw - posInPage;
        segEnd = Math.min(a.length, i + boundary);
      }
      const sa = a.subarray(i, segEnd);
      const sb = b ? b.subarray(i, segEnd) : null;
      this.hashA.update(sa);
      if (sb) this.hashB.update(sb);
      if (inData) this._data(sa, sb);
      else if (sb) for (let k = 0; k < sa.length; k++) if (sa[k] !== sb[k]) this.oobDiffBytes++;
      this.raw += sa.length;
      i = segEnd;
    }
  }

  _data(sa, sb) {
    const start = this.data;
    const end = start + sa.length;
    // diferencias por bloque
    if (sb) {
      for (let k = 0; k < sa.length; k++) {
        const x = sa[k] ^ sb[k];
        if (x) {
          this.diffBytes++;
          this.diffBits += POP[x];
          const idx = Math.floor((start + k) / this.blockSize);
          let bl = this.blocks.get(idx);
          if (!bl) {
            if (this.blocks.size >= this.maxBlocks) { this.blocksTruncated = true; continue; }
            bl = { index: idx, bytes: 0, bits: 0, first: start + k };
            this.blocks.set(idx, bl);
          }
          bl.bytes++; bl.bits += POP[x];
        }
      }
    }
    // particiones
    for (const p of this.parts) {
      const pEnd = p.offset + p.size;
      if (pEnd <= start || p.offset >= end) continue;
      const from = Math.max(p.offset, start) - start;
      const to = Math.min(pEnd, end) - start;
      const pa = sa.subarray(from, to);
      p.hA.update(pa);
      p.seen += pa.length;
      if (sb) { const pb = sb.subarray(from, to); p.hB.update(pb); if (p.calib) count(p, pb, 'B'); for (let k = 0; k < pa.length; k++) if (pa[k] !== pb[k]) p.diff++; }
      if (p.calib) count(p, pa, 'A');
    }
    this.data = end;
  }

  /** Resultado final. Se puede llamar una sola vez. */
  result() {
    const hashA = this.hashA.digestHex();
    const hashB = this.hashB ? this.hashB.digestHex() : null;
    const blocks = [...this.blocks.values()].sort((x, y) => x.index - y.index).map((bl) => ({
      ...bl,
      offset: bl.index * this.blockSize,
      // Pocos bits distintos en un bloque suele ser un bitflip de lectura, no datos distintos
      kind: bl.bits <= 4 ? 'posible-bitflip' : 'diferencia',
    }));
    const partitions = this.parts.map((p) => {
      const complete = p.seen === p.size;
      const r = {
        name: p.name, offset: p.offset, size: p.size, calib: p.calib, complete,
        hashA: complete ? p.hA.digestHex() : null,
        hashB: complete && p.hB ? p.hB.digestHex() : null,
        diffBytes: p.diff,
      };
      if (p.calib) {
        r.calibCheck = calibVerdict(p, complete, !!p.hB);
      }
      return r;
    });
    return {
      rawBytes: this.raw, dataBytes: this.data, hashA, hashB,
      identical: hashB != null ? hashA === hashB : null,
      diffBytes: this.diffBytes, diffBits: this.diffBits, oobDiffBytes: this.oobDiffBytes,
      blocks, blocksTruncated: this.blocksTruncated, blockSize: this.blockSize, partitions,
    };
  }
}

function count(p, arr, which) {
  let ff = 0, z = 0;
  for (let k = 0; k < arr.length; k++) { const v = arr[k]; if (v === 0xff) ff++; else if (v === 0) z++; }
  if (which === 'A') { p.ffA += ff; p.zeroA += z; } else { p.ffB += ff; p.zeroB += z; }
}

function calibVerdict(p, complete, two) {
  const alerts = [];
  if (!complete) alerts.push({ level: 'grave', msg: `La partición "${p.name}" no está completa en el dump (${p.seen} de ${p.size} bytes).` });
  const check = (ff, zero, label) => {
    if (!p.seen) return;
    if (ff === p.seen) alerts.push({ level: 'grave', msg: `${label}: "${p.name}" está toda en 0xFF (vacía o borrada). La calibración no se puede recuperar de otro lado.` });
    else if (zero === p.seen) alerts.push({ level: 'grave', msg: `${label}: "${p.name}" está toda en 0x00. Lectura fallida o partición dañada.` });
  };
  check(p.ffA, p.zeroA, 'Dump A');
  if (two) check(p.ffB, p.zeroB, 'Dump B');
  if (two && p.diff > 0) alerts.push({ level: 'grave', msg: `"${p.name}" difiere entre los dos dumps en ${p.diff} bytes. Repetí la lectura antes de seguir.` });
  const ok = alerts.length === 0;
  return { ok, alerts, ffRatioA: p.seen ? p.ffA / p.seen : null };
}

/** Recorre dos fuentes de bytes por trozos. `read(offset, len)` devuelve Promise<Uint8Array>. */
export async function compareSources({ sizeA, sizeB = null, readA, readB = null, chunk = 4 * 1024 * 1024, onProgress, ...opts }) {
  const two = !!readB;
  const common = two ? Math.min(sizeA, sizeB) : sizeA;
  const cmp = new DumpComparer({ ...opts, two });
  for (let off = 0; off < common; off += chunk) {
    const len = Math.min(chunk, common - off);
    const [a, b] = await Promise.all([readA(off, len), two ? readB(off, len) : null]);
    cmp.feed(a, b);
    if (onProgress) onProgress(Math.min(1, (off + len) / common));
  }
  // Si un dump es más largo, el resto entra igual en su hash completo (no en la comparación)
  const tail = async (size, read, h) => {
    for (let off = common; off < size; off += chunk) h.update(await read(off, Math.min(chunk, size - off)));
  };
  if (two) { await tail(sizeA, readA, cmp.hashA); await tail(sizeB, readB, cmp.hashB); }
  const r = cmp.result();
  r.sizeA = sizeA; r.sizeB = sizeB; r.sizeMismatch = two && sizeA !== sizeB;
  if (r.sizeMismatch) r.comparedBytes = common;
  return r;
}
