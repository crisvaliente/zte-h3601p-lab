// Analizador de logs de arranque por UART. Extrae lo que encuentra y deja constancia de lo que no.
// Nunca adivina: cada campo viene con la línea de la que salió (evidencia) o como "no encontrado".

import { findPartitions, checkPartitions } from './mtd.js';
import { EXPECTED, EXPECTED_FLASH_BYTES } from './v9.js';

// Restos típicos de una UART mal configurada o del ruido al encender.
// eslint-disable-next-line no-control-regex
const CTRL_RE = /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g;
const ANSI_RE = /\x1b\[[0-9;?]*[A-Za-z]/g;

export function cleanLog(raw) {
  return String(raw).replace(ANSI_RE, '').replace(/\r\n?/g, '\n').replace(CTRL_RE, '');
}

/** Proporción de caracteres no imprimibles: si es alta, la velocidad de la UART probablemente está mal. */
export function garbageRatio(raw) {
  const s = String(raw);
  if (!s.length) return 0;
  let bad = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if ((c < 32 && c !== 9 && c !== 10 && c !== 13) || c === 0xfffd || (c >= 0x7f && c < 0xa0)) bad++;
  }
  return bad / s.length;
}

const RULES = [
  { key: 'bootloader', re: /^\s*(U-Boot\s+\S+.*)$/im },
  { key: 'bootloader', re: /^\s*((?:CFE|Bootloader|BootROM|ZTE[^\n]*boot)[^\n]*version[^\n]*)$/im },
  { key: 'kernel', re: /(Linux version\s+\S+)/i },
  { key: 'soc', re: /\b(ZX\d{6}[A-Z]?)\b/i },
  { key: 'soc', re: /(?:Machine model|Machine|SoC|CPU)\s*[:=]\s*([^\n]+)/i },
  { key: 'cpu', re: /(CPU:?\s*ARMv7[^\n]*|Cortex-?A\d+[^\n]*)/i },
  { key: 'flash', re: /\b(W25N\w+)\b/i },
  { key: 'flash', re: /((?:spi[-_ ]?nand|SPI-NAND|nand)[^\n]*(?:id|ID|detected|found|MiB|Mbit|Gbit)[^\n]*)/i },
  // "mt7916e" es el nombre del driver PCIe de mt76, no el chip: se lee sin la "e"
  { key: 'wifi', re: /\b(MT79\d\d(?:[A-DF-Z]\w*)?)(?:e)?\b/i },
  { key: 'wifi', re: /(mt76\w*[^\n]*)/i },
  { key: 'uart', re: /(console=\S+|serial0:\S+|ttyS\d,\d+\S*|baud(?:rate)?\s*[:=]?\s*\d+)/i },
];

const RAM_RULES = [
  { re: /DRAM:\s*([\d.]+)\s*(MiB|GiB|MB|GB)/i, kind: 'dram' },
  { re: /Memory:\s*\d+K\/(\d+)K available/i, kind: 'memK' },
  { re: /Memory:\s*(\d+)MB\b/i, kind: 'memMB' },
];

const ERROR_RE = /\b(error|fail(?:ed|ure)?|panic|oops|timeout|corrupt|ecc|uncorrectable|bad block|bad eraseblock)\b/i;
const BADBLOCK_RE = /bad (?:erase)?block[^\n]*?(?:at\s*)?(0x[0-9a-f]+)/i;

function lineOf(text, index) {
  const start = text.lastIndexOf('\n', index - 1) + 1;
  let end = text.indexOf('\n', index);
  if (end < 0) end = text.length;
  return { line: text.slice(0, start).split('\n').length, text: text.slice(start, end).trim() };
}

export function parseBootLog(raw) {
  const ratio = garbageRatio(raw);
  const text = cleanLog(raw);
  const fields = {};
  for (const r of RULES) {
    if (fields[r.key]) continue;
    const m = r.re.exec(text);
    if (m) fields[r.key] = { value: m[1].trim(), evidence: lineOf(text, m.index) };
  }

  let ramMiB = null;
  for (const r of RAM_RULES) {
    const m = r.re.exec(text);
    if (!m) continue;
    let v = parseFloat(m[1]);
    if (r.kind === 'dram') v = /g/i.test(m[2]) ? v * 1024 : v;
    else if (r.kind === 'memK') v = v / 1024;
    ramMiB = Math.round(v);
    fields.ram = { value: `${ramMiB} MiB`, evidence: lineOf(text, m.index), note: r.kind === 'memK' ? 'Memoria que reporta el kernel; suele ser algo menos que la física' : undefined };
    break;
  }

  const table = findPartitions(text, EXPECTED_FLASH_BYTES);
  const partitionIssues = table ? checkPartitions(table.parts, EXPECTED_FLASH_BYTES) : [];

  const errors = [];
  const badBlocks = [];
  text.split('\n').forEach((l, i) => {
    if (ERROR_RE.test(l)) errors.push({ line: i + 1, text: l.trim() });
    const b = BADBLOCK_RE.exec(l);
    if (b) badBlocks.push({ line: i + 1, offset: parseInt(b[1], 16), text: l.trim() });
  });

  const lineCount = text.split('\n').length;
  const warnings = [];
  if (ratio > 0.05) warnings.push('Mucho texto ilegible: revisá la velocidad (115200 8N1), GND compartido y que TX/RX no estén invertidos.');
  if (!text.trim()) warnings.push('El log está vacío.');
  else if (!table) warnings.push('No se encontró tabla de particiones. Puede que el log esté cortado antes de que arranque el kernel.');
  if (text.trim() && !/Linux version/i.test(text)) warnings.push('No aparece el arranque del kernel ("Linux version"): el log puede estar cortado o el equipo se quedó en el bootloader.');

  return { fields, ramMiB, partitions: table, partitionIssues, errors, badBlocks, garbageRatio: ratio, lineCount, warnings };
}

/** Compara lo extraído con el perfil esperado. */
export function compareWithExpected(parsed) {
  return EXPECTED.map((f) => {
    const found = parsed.fields[f.key];
    if (!found) return { ...pick(f), status: 'no-encontrado', found: null };
    let status = 'difiere';
    if (f.match(found.value, parsed)) status = 'coincide';
    else if (f.matchAlt && f.matchAlt(found.value, parsed)) status = 'parecido';
    return { ...pick(f), status, found };
  });
}

function pick(f) {
  return { key: f.key, label: f.label, expected: f.expected, alternatives: f.alternatives, sources: f.sources };
}
