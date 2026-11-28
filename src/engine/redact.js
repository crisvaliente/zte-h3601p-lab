// Oculta identificadores antes de copiar o compartir un log: MAC, números de serie,
// claves Wi-Fi o de administración que algunos firmwares imprimen, e IP públicas.
// Es un filtro de buena fe, no una garantía: revisá el resultado antes de publicarlo.

const MAC_RE = /\b([0-9a-f]{2})([:-])[0-9a-f]{2}\2[0-9a-f]{2}\2[0-9a-f]{2}\2[0-9a-f]{2}\2[0-9a-f]{2}\b/gi;
const KV_RE = /\b(serial(?:[_ -]?(?:no|num(?:ber)?))?|s\/?n|sn|gpon_?sn|ethaddr|eth\daddr|wlan\d?addr|mac(?:addr)?|imei|ssid|psk|wpa_?key|passphrase|key|pass(?:word|wd)?|admin_?pass|token|secret)(\s*[:=]\s*|\s+)("[^"]*"|\S+)/gi;
const IPV4_RE = /\b((?:\d{1,3}\.){3}\d{1,3})\b/g;

function isPrivateIp(ip) {
  const p = ip.split('.').map(Number);
  if (p.some((x) => x > 255)) return true; // no es IP: no tocar
  return p[0] === 10 || p[0] === 127 || p[0] === 0 || (p[0] === 192 && p[1] === 168) || (p[0] === 172 && p[1] >= 16 && p[1] <= 31) || (p[0] === 169 && p[1] === 254) || p[0] >= 224;
}

export function redact(text) {
  const counts = { mac: 0, clave: 0, ip: 0 };
  let out = String(text).replace(MAC_RE, (m, first, sep) => { counts.mac++; return ['XX', 'XX', 'XX', 'XX', 'XX', 'XX'].join(sep); });
  out = out.replace(KV_RE, (m, k, sep, v) => {
    if (/^X{2}([:-]X{2}){5}$/.test(v) || v === '<oculto>') return m;
    // "key" y "pass" aparecen en líneas inocentes ("key press"): exigir separador explícito
    if (/^(key|pass)$/i.test(k) && !/[:=]/.test(sep)) return m;
    counts.clave++;
    return `${k}${sep}<oculto>`;
  });
  out = out.replace(IPV4_RE, (ip, _g, offset, whole) => {
    // No confundir versiones ("Linux version 5.4.55.1", "v1.2.3.4") con direcciones IP
    const before = whole.slice(Math.max(0, offset - 12), offset);
    if (/(version\s*|v|[\w.-])$/i.test(before)) return ip;
    if (isPrivateIp(ip)) return ip;
    counts.ip++;
    return '<ip-publica>';
  });
  return { text: out, counts };
}
