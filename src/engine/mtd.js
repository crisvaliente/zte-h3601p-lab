// Tablas de particiones MTD: lectura de los formatos más comunes en logs de arranque,
// normalización y chequeos de coherencia (solapes, huecos, fuera de la flash).

const KERNEL_RE = /0x([0-9a-f]{8,16})\s*-\s*0x([0-9a-f]{8,16})\s*:\s*"([^"]+)"/i;
const PROC_RE = /^\s*(mtd\d+):\s*([0-9a-f]{8})\s+([0-9a-f]{8})\s+"([^"]+)"/i;
const MTDPARTS_RE = /mtdparts=([^\s]+)/i;

/** Convierte "1M", "512k", "0x20000", "4096" a bytes. */
export function parseSize(s) {
  const m = /^(0x[0-9a-f]+|\d+)([kmg])?$/i.exec(String(s).trim());
  if (!m) return null;
  let n = m[1].toLowerCase().startsWith('0x') ? parseInt(m[1], 16) : parseInt(m[1], 10);
  const mult = { k: 1024, m: 1024 ** 2, g: 1024 ** 3 }[(m[2] || '').toLowerCase()] || 1;
  return n * mult;
}

/** Lee `mtdparts=dev:1M(uboot),512k@0x100000(env)ro,-(rest)` (formato de cmdline del kernel). */
export function parseMtdparts(str, totalSize = null) {
  const m = MTDPARTS_RE.exec(str);
  if (!m) return null;
  const devices = m[1].split(';');
  const out = [];
  for (const dev of devices) {
    const colon = dev.indexOf(':');
    if (colon < 0) continue;
    const device = dev.slice(0, colon);
    let offset = 0;
    for (const part of dev.slice(colon + 1).split(',')) {
      const pm = /^(-|[0-9a-fx]+[kmg]?)(?:@([0-9a-fx]+[kmg]?))?(?:\(([^)]*)\))?(ro)?(lk)?$/i.exec(part.trim());
      if (!pm) { out.push({ device, name: part, error: 'no se pudo leer' }); continue; }
      if (pm[2]) offset = parseSize(pm[2]);
      let size = pm[1] === '-' ? (totalSize != null ? totalSize - offset : null) : parseSize(pm[1]);
      out.push({ device, name: pm[3] || `(sin nombre ${out.length})`, offset, size, readOnly: !!pm[4], source: 'mtdparts', fillsRest: pm[1] === '-' });
      if (size != null) offset += size;
    }
  }
  return out;
}

/** Busca la tabla de particiones en un texto de log. Devuelve {format, parts} o null. */
export function findPartitions(text, totalSize = null) {
  const lines = text.split(/\r?\n/);
  const kernel = [];
  const proc = [];
  for (const line of lines) {
    let m = KERNEL_RE.exec(line);
    if (m) {
      const start = parseInt(m[1], 16), end = parseInt(m[2], 16);
      kernel.push({ name: m[3], offset: start, size: end - start, source: 'kernel' });
      continue;
    }
    m = PROC_RE.exec(line);
    if (m) proc.push({ name: m[4], mtd: m[1], offset: null, size: parseInt(m[2], 16), eraseSize: parseInt(m[3], 16), source: 'proc' });
  }
  if (kernel.length) return { format: 'kernel', parts: dedupe(kernel) };
  const mp = parseMtdparts(text, totalSize);
  if (mp && mp.length) return { format: 'mtdparts', parts: mp };
  if (proc.length) return { format: 'proc', parts: proc };
  return null;
}

// Un log puede imprimir la tabla dos veces (U-Boot y kernel, o dos arranques pegados).
function dedupe(parts) {
  const seen = new Set();
  return parts.filter((p) => {
    const k = `${p.name}|${p.offset}|${p.size}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/**
 * Chequeos de coherencia. Las particiones "contenedor" (que cubren toda la flash, como
 * "ALL" o "whole flash") se excluyen de solapes porque es normal que contengan a las demás.
 */
export function checkPartitions(parts, totalSize = null) {
  const issues = [];
  const withOffset = parts.filter((p) => p.offset != null && p.size != null);
  const container = (p) => (totalSize != null && p.offset === 0 && p.size >= totalSize) || /^(all|whole.?flash|nand|flash)$/i.test(p.name);
  const real = withOffset.filter((p) => !container(p)).sort((a, b) => a.offset - b.offset);
  for (let i = 1; i < real.length; i++) {
    const prev = real[i - 1], cur = real[i];
    const prevEnd = prev.offset + prev.size;
    if (cur.offset < prevEnd) issues.push({ level: 'warn', msg: `"${cur.name}" se solapa con "${prev.name}"` });
    else if (cur.offset > prevEnd) issues.push({ level: 'info', msg: `Hueco de ${fmtBytes(cur.offset - prevEnd)} entre "${prev.name}" y "${cur.name}"` });
  }
  if (totalSize != null) {
    for (const p of withOffset) if (p.offset + p.size > totalSize) issues.push({ level: 'warn', msg: `"${p.name}" termina fuera de la flash (${fmtBytes(totalSize)})` });
  }
  for (const p of parts) if (p.size === 0) issues.push({ level: 'warn', msg: `"${p.name}" tiene tamaño 0` });
  if (parts.some((p) => p.offset == null)) issues.push({ level: 'info', msg: 'La tabla no trae offsets (formato /proc/mtd): no se pueden calcular hashes por partición' });
  return issues;
}

/** Nombres típicos de la partición con calibración de radio / datos de fábrica. */
export const CALIB_NAME_RE = /^(factory|art|wifi|wlan|rf|caldata|calib|calibration|eeprom|radio|wlan_?cal|mtk_?factory)/i;

export function guessCalibration(parts) {
  return parts.filter((p) => CALIB_NAME_RE.test(p.name));
}

export function fmtBytes(n) {
  if (n == null) return '¿?';
  const u = ['B', 'KiB', 'MiB', 'GiB'];
  let i = 0, v = n;
  while (v >= 1024 && i < u.length - 1 && v % 1024 === 0) { v /= 1024; i++; }
  if (v >= 1024 && i < u.length - 1) { while (v >= 1024 && i < u.length - 1) { v /= 1024; i++; } return `${v.toFixed(2)} ${u[i]}`; }
  return `${v} ${u[i]}`;
}

export function hex(n, pad = 8) {
  return n == null ? '¿?' : '0x' + n.toString(16).padStart(pad, '0');
}
