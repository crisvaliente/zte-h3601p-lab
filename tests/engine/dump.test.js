import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { classifySize, DumpComparer, compareSources, GEOMETRIES } from '../../src/engine/dump.js';

const MiB = 1024 * 1024;
const sha = (b) => createHash('sha256').update(b).digest('hex');

// Dump sintético determinista: contenido "aleatorio" reproducible por semilla
function synth(size, seed = 1) {
  const b = new Uint8Array(size);
  let s = seed >>> 0;
  for (let i = 0; i < size; i++) { s = (s * 1664525 + 1013904223) >>> 0; b[i] = s >>> 24; }
  return b;
}
const reader = (buf) => async (off, len) => buf.subarray(off, off + len);
const run = (a, b, opts = {}) => compareSources({ sizeA: a.length, sizeB: b ? b.length : null, readA: reader(a), readB: b ? reader(b) : null, chunk: 100000, ...opts });

// ---------- tamaños ----------
test('classifySize: 256 MiB exactos son datos solos', () => {
  assert.equal(classifySize(256 * MiB, 256 * MiB).kind, 'datos');
});

test('classifySize: 256 MiB + OOB de 128 por página', () => {
  const r = classifySize(131072 * (2048 + 128), 256 * MiB);
  assert.equal(r.kind, 'datos+oob');
  assert.equal(r.geometry.oobSize, 128);
  assert.equal(r.dataSize, 256 * MiB);
});

test('classifySize: OOB de 64 también se reconoce', () => {
  const r = classifySize(131072 * (2048 + 64), 256 * MiB);
  assert.equal(r.geometry.oobSize, 64);
});

test('classifySize: dump cortado queda como desconocido', () => {
  assert.equal(classifySize(256 * MiB - 12345, 256 * MiB).kind, 'desconocido');
});

test('classifySize: potencia de 2 menor avisa de posible dump parcial', () => {
  const r = classifySize(64 * MiB, 256 * MiB);
  assert.equal(r.kind, 'datos');
  assert.match(r.notes.join(' '), /parcial/);
});

// ---------- comparación ----------
test('dos dumps idénticos: mismo hash, igual al de node:crypto, sin bloques distintos', async () => {
  const a = synth(1 * MiB);
  const r = await run(a, a.slice());
  assert.equal(r.identical, true);
  assert.equal(r.hashA, sha(a));
  assert.equal(r.blocks.length, 0);
});

test('un bit distinto: un bloque marcado como posible bitflip en el offset correcto', async () => {
  const a = synth(1 * MiB), b = a.slice();
  b[300000] ^= 0x04;
  const r = await run(a, b, { blockSize: 131072 });
  assert.equal(r.identical, false);
  assert.equal(r.diffBytes, 1);
  assert.equal(r.diffBits, 1);
  assert.equal(r.blocks.length, 1);
  assert.equal(r.blocks[0].index, 2);
  assert.equal(r.blocks[0].offset, 262144);
  assert.equal(r.blocks[0].first, 300000);
  assert.equal(r.blocks[0].kind, 'posible-bitflip');
});

test('una zona distinta: queda como diferencia real', async () => {
  const a = synth(1 * MiB), b = a.slice();
  for (let i = 500000; i < 500100; i++) b[i] = ~b[i] & 0xff;
  const r = await run(a, b, { blockSize: 131072 });
  assert.equal(r.blocks.length, 1);
  assert.equal(r.blocks[0].kind, 'diferencia');
  assert.equal(r.diffBytes, 100);
});

test('tope de bloques listados', async () => {
  const a = synth(256 * 1024), b = a.map((x) => x ^ 1);
  const r = await run(a, b, { blockSize: 1024, maxBlocks: 10 });
  assert.equal(r.blocks.length, 10);
  assert.equal(r.blocksTruncated, true);
  assert.equal(r.diffBytes, 256 * 1024);
});

test('distinto tamaño: compara el tramo común y el hash completo incluye todo', async () => {
  const a = synth(300000), b = a.slice(0, 200000);
  const r = await run(a, b);
  assert.equal(r.sizeMismatch, true);
  assert.equal(r.comparedBytes, 200000);
  assert.equal(r.diffBytes, 0);
  assert.equal(r.hashA, sha(a));
  assert.equal(r.hashB, sha(b));
  assert.equal(r.identical, false);
});

test('un solo dump: hash y particiones, sin comparación', async () => {
  const a = synth(400000);
  const r = await run(a, null, { partitions: [{ name: 'p', offset: 100, size: 1000 }] });
  assert.equal(r.hashB, null);
  assert.equal(r.identical, null);
  assert.equal(r.partitions[0].hashA, sha(a.subarray(100, 1100)));
});

// ---------- particiones ----------
const PARTS = [
  { name: 'uboot', offset: 0, size: 65536 },
  { name: 'wifi', offset: 65536, size: 32768 },
  { name: 'rootfs', offset: 98304, size: 1 * MiB - 98304 },
];

test('hash por partición = hash del tramo, aunque los trozos no estén alineados', async () => {
  const a = synth(1 * MiB);
  const r = await run(a, a.slice(), { partitions: PARTS, calibration: ['wifi'] });
  for (const p of r.partitions) assert.equal(p.hashA, sha(a.subarray(p.offset, p.offset + p.size)), p.name);
  const wifi = r.partitions.find((p) => p.name === 'wifi');
  assert.equal(wifi.calib, true);
  assert.equal(wifi.calibCheck.ok, true);
});

test('calibración toda en 0xFF: alerta grave', async () => {
  const a = synth(1 * MiB);
  a.fill(0xff, 65536, 65536 + 32768);
  const r = await run(a, a.slice(), { partitions: PARTS, calibration: ['wifi'] });
  const c = r.partitions.find((p) => p.name === 'wifi').calibCheck;
  assert.equal(c.ok, false);
  assert.ok(c.alerts.some((x) => x.level === 'grave' && /0xFF/.test(x.msg)));
});

test('calibración toda en 0x00 en un solo dump: alerta grave para ese dump', async () => {
  const a = synth(1 * MiB), b = a.slice();
  b.fill(0, 65536, 65536 + 32768);
  const c = (await run(a, b, { partitions: PARTS, calibration: ['wifi'] })).partitions.find((p) => p.name === 'wifi').calibCheck;
  assert.ok(c.alerts.some((x) => /Dump B/.test(x.msg) && /0x00/.test(x.msg)));
  assert.ok(c.alerts.some((x) => /difiere/.test(x.msg)));
});

test('calibración que difiere entre dumps aunque sea un byte: alerta grave', async () => {
  const a = synth(1 * MiB), b = a.slice();
  b[70000] ^= 0x80;
  const r = await run(a, b, { partitions: PARTS, calibration: ['wifi'] });
  const wifi = r.partitions.find((p) => p.name === 'wifi');
  assert.equal(wifi.diffBytes, 1);
  assert.equal(wifi.calibCheck.ok, false);
  assert.equal(r.partitions.find((p) => p.name === 'rootfs').diffBytes, 0);
});

test('partición fuera del dump: queda incompleta y sin hash', async () => {
  const a = synth(100000);
  const r = await run(a, a.slice(), { partitions: [{ name: 'wifi', offset: 90000, size: 20000 }], calibration: ['wifi'] });
  const p = r.partitions[0];
  assert.equal(p.complete, false);
  assert.equal(p.hashA, null);
  assert.ok(p.calibCheck.alerts.some((x) => /no está completa/.test(x.msg)));
});

// ---------- OOB ----------
function withOob(data, g, oobSeed = 7) {
  const pages = data.length / g.pageSize;
  const out = new Uint8Array(pages * (g.pageSize + g.oobSize));
  const oob = synth(pages * g.oobSize, oobSeed);
  for (let p = 0; p < pages; p++) {
    out.set(data.subarray(p * g.pageSize, (p + 1) * g.pageSize), p * (g.pageSize + g.oobSize));
    out.set(oob.subarray(p * g.oobSize, (p + 1) * g.oobSize), p * (g.pageSize + g.oobSize) + g.pageSize);
  }
  return out;
}

test('con OOB: particiones y bloques se calculan sobre los datos, sin el área spare', async () => {
  const g = GEOMETRIES[0];
  const data = synth(64 * g.pageSize * 4);
  const rawA = withOob(data, g, 7);
  const dataB = data.slice(); dataB[200000] ^= 1;
  const rawB = withOob(dataB, g, 8); // OOB distinto (p.ej. ECC o marcas)
  const parts = [{ name: 'wifi', offset: 131072, size: 131072 }];
  const r = await run(rawA, rawB, { geometry: g, blockSize: 131072, partitions: parts, calibration: ['wifi'] });
  assert.equal(r.dataBytes, data.length);
  assert.equal(r.partitions[0].hashA, sha(data.subarray(131072, 262144)));
  assert.equal(r.diffBytes, 1);
  assert.equal(r.blocks[0].index, 1);
  assert.ok(r.oobDiffBytes > 0);
});

test('feed rechaza trozos de distinto tamaño', () => {
  const c = new DumpComparer();
  assert.throws(() => c.feed(new Uint8Array(4), new Uint8Array(3)));
});
