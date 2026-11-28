import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash, randomBytes } from 'node:crypto';
import { Sha256, sha256Hex } from '../../src/engine/sha256.js';
import { parseSize, parseMtdparts, findPartitions, checkPartitions, guessCalibration, fmtBytes } from '../../src/engine/mtd.js';
import { parseBootLog, compareWithExpected, garbageRatio } from '../../src/engine/bootlog.js';
import { redact } from '../../src/engine/redact.js';

const enc = (s) => new TextEncoder().encode(s);
const LOG = readFileSync(new URL('../../data/log_sintetico_v9.txt', import.meta.url), 'utf8');

// ---------- SHA-256 ----------
test('SHA-256: vectores del NIST (FIPS 180-4, ejemplos)', () => {
  assert.equal(sha256Hex(enc('')), 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  assert.equal(sha256Hex(enc('abc')), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  assert.equal(sha256Hex(enc('abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq')), '248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1');
});

test('SHA-256: un millón de "a" (vector largo del NIST), alimentado en trozos', () => {
  const h = new Sha256();
  const chunk = new Uint8Array(1000).fill(0x61);
  for (let i = 0; i < 1000; i++) h.update(chunk);
  assert.equal(h.digestHex(), 'cdc76e5c9914fb9281a1c7e284d73e67f1809a48a497200e046d39ccc7112cd0');
});

test('SHA-256: igual a node:crypto con cortes de tamaño arbitrario', () => {
  for (let t = 0; t < 20; t++) {
    const data = randomBytes(1 + Math.floor(Math.random() * 5000));
    const h = new Sha256();
    let i = 0;
    while (i < data.length) { const n = 1 + Math.floor(Math.random() * 200); h.update(data.subarray(i, i + n)); i += n; }
    assert.equal(h.digestHex(), createHash('sha256').update(data).digest('hex'));
  }
});

test('SHA-256: bordes de relleno (55, 56, 63, 64, 65 bytes)', () => {
  for (const n of [55, 56, 63, 64, 65, 119, 120, 128]) {
    const d = randomBytes(n);
    assert.equal(sha256Hex(d), createHash('sha256').update(d).digest('hex'), `n=${n}`);
  }
});

// ---------- MTD ----------
test('parseSize entiende k, M, hex y decimal', () => {
  assert.equal(parseSize('1M'), 1048576);
  assert.equal(parseSize('512k'), 524288);
  assert.equal(parseSize('0x20000'), 131072);
  assert.equal(parseSize('4096'), 4096);
  assert.equal(parseSize('nada'), null);
});

test('mtdparts de la línea de comandos, con @offset, ro y "-"', () => {
  const p = parseMtdparts('console=ttyS0 mtdparts=spi-nand0:1M(uboot),256k(env)ro,1M@0x200000(wifi),-(rest)', 8 * 1024 * 1024);
  assert.deepEqual(p.map((x) => [x.name, x.offset, x.size, x.readOnly]), [
    ['uboot', 0, 1048576, false],
    ['env', 1048576, 262144, true],
    ['wifi', 0x200000, 1048576, false],
    ['rest', 0x300000, 8 * 1024 * 1024 - 0x300000, false],
  ]);
});

test('findPartitions: formato del kernel y deduplicado', () => {
  const t = '0x000000000000-0x000000100000 : "uboot"\n0x000000100000-0x000000200000 : "wifi"\n0x000000000000-0x000000100000 : "uboot"';
  const r = findPartitions(t);
  assert.equal(r.format, 'kernel');
  assert.equal(r.parts.length, 2);
});

test('findPartitions: /proc/mtd sin offsets', () => {
  const r = findPartitions('dev:    size   erasesize  name\nmtd0: 00100000 00020000 "uboot"\nmtd1: 00100000 00020000 "wifi"');
  assert.equal(r.format, 'proc');
  assert.equal(r.parts[1].size, 0x100000);
  assert.ok(checkPartitions(r.parts).some((i) => /no trae offsets/.test(i.msg)));
});

test('checkPartitions detecta solape, hueco y fuera de la flash; ignora el contenedor ALL', () => {
  const parts = [
    { name: 'ALL', offset: 0, size: 0x400000 },
    { name: 'a', offset: 0, size: 0x100000 },
    { name: 'b', offset: 0x80000, size: 0x100000 },
    { name: 'c', offset: 0x300000, size: 0x200000 },
  ];
  const msgs = checkPartitions(parts, 0x400000).map((i) => i.msg).join('\n');
  assert.match(msgs, /"b" se solapa con "a"/);
  assert.match(msgs, /Hueco/);
  assert.match(msgs, /"c" termina fuera/);
  assert.doesNotMatch(msgs, /ALL/);
});

test('guessCalibration reconoce nombres típicos', () => {
  const names = guessCalibration([{ name: 'uboot' }, { name: 'wifi' }, { name: 'Factory' }, { name: 'art' }, { name: 'rootfs' }]).map((p) => p.name);
  assert.deepEqual(names, ['wifi', 'Factory', 'art']);
});

test('fmtBytes', () => {
  assert.equal(fmtBytes(256 * 1024 * 1024), '256 MiB');
  assert.equal(fmtBytes(131072), '128 KiB');
  assert.equal(fmtBytes(1536), '1.50 KiB');
});

// ---------- Log ----------
test('log sintético: extrae los campos con su línea de evidencia', () => {
  const r = parseBootLog(LOG);
  assert.match(r.fields.bootloader.value, /^U-Boot 2016\.07/);
  assert.equal(r.fields.kernel.value, 'Linux version 5.4.55');
  assert.equal(r.fields.soc.value, 'ZX279128S');
  assert.equal(r.fields.flash.value, 'W25N02KV');
  assert.equal(r.fields.wifi.value.toUpperCase(), 'MT7916');
  assert.equal(r.ramMiB, 256);
  assert.ok(r.fields.soc.evidence.line > 0);
  assert.equal(r.partitions.format, 'kernel');
  assert.equal(r.partitions.parts.length, 7);
  assert.equal(r.partitionIssues.length, 0);
  assert.equal(r.badBlocks.length, 1);
  assert.equal(r.badBlocks[0].offset, 0x0f800000);
  assert.ok(r.errors.some((e) => /ECC error/.test(e.text)));
});

test('log sintético: todo coincide con el perfil esperado', () => {
  const cmp = compareWithExpected(parseBootLog(LOG));
  for (const c of cmp) assert.equal(c.status, 'coincide', c.key);
});

test('otro SoC y otro Wi-Fi quedan como "parecido", no como "coincide"', () => {
  const cmp = compareWithExpected(parseBootLog('Machine model: ZTE ZX279128R\nmt7915e 0000:01:00.0: MT7915 found\nDRAM: 256 MiB'));
  const by = Object.fromEntries(cmp.map((c) => [c.key, c.status]));
  assert.equal(by.soc, 'parecido');
  assert.equal(by.wifi, 'parecido');
  assert.equal(by.ram, 'coincide');
  assert.equal(by.flash, 'no-encontrado');
});

test('log cortado en U-Boot: avisa que no hay kernel ni particiones', () => {
  const r = parseBootLog(LOG.split('Starting kernel')[0]);
  assert.equal(r.partitions, null);
  assert.ok(r.warnings.some((w) => /tabla de particiones/.test(w)));
  assert.ok(r.warnings.some((w) => /Linux version/.test(w)));
});

test('log vacío no rompe nada', () => {
  const r = parseBootLog('');
  assert.deepEqual(r.fields, {});
  assert.ok(r.warnings.some((w) => /vacío/.test(w)));
  assert.ok(compareWithExpected(r).every((c) => c.status === 'no-encontrado'));
});

test('basura de baudios incorrectos se detecta', () => {
  const junk = '\u0000\u0013�\u0007ÿ\u001f'.repeat(50) + 'U-Boot';
  assert.ok(garbageRatio(junk) > 0.5);
  assert.ok(parseBootLog(junk).warnings.some((w) => /115200/.test(w)));
});

test('secuencias ANSI y CRLF se limpian', () => {
  const r = parseBootLog('\x1b[0;32mU-Boot 2020.01\x1b[0m\r\nDRAM:  128 MiB\r\n');
  assert.equal(r.fields.bootloader.value, 'U-Boot 2020.01');
  assert.equal(r.ramMiB, 128);
});

// ---------- Ocultar identificadores ----------
test('redact oculta MAC, serie e IP pública; respeta IP privadas y versiones', () => {
  const { text, counts } = redact(LOG + '\nlan 192.168.1.1\nLinux version 5.4.55.1\npassword=hunter2\nkey press detected');
  assert.doesNotMatch(text, /88:5D:FB/i);
  assert.doesNotMatch(text, /ZTEEH1SINTETICO0001/);
  assert.doesNotMatch(text, /200\.40\.30\.20/);
  assert.doesNotMatch(text, /hunter2/);
  assert.match(text, /192\.168\.1\.1/);
  assert.match(text, /5\.4\.55\.1/);
  assert.match(text, /key press detected/);
  assert.ok(counts.mac >= 1 && counts.clave >= 2 && counts.ip === 1);
});
