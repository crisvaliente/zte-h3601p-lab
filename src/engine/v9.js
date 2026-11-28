// Perfil "esperado" del ZTE ZXHN H3601P. Nada de esto está verificado con el equipo real.
// Cada campo dice de dónde sale. Estado posible: 'a-confirmar' (fuente secundaria, no verificada)
// o 'confirmado' (lo marca Cristian cuando lo vea en su placa o en su log).

export const SOURCES = {
  resumen: {
    id: 'resumen',
    title: 'Notas propias de sesiones anteriores, atribuidas al port comunitario wmemcmp/h3601p',
    url: 'https://github.com/wmemcmp/h3601p',
    note: 'Al 28/11/2026 ese repositorio aparece vacío: los datos no se pudieron volver a comprobar.',
  },
  foroOpenwrt: {
    id: 'foroOpenwrt',
    title: 'Foro de OpenWrt: "Why do affordable Wi-Fi 6 routers like the ZTE ZXHN E1600 and H3601 not support OpenWrt?"',
    url: 'https://forum.openwrt.org/t/why-do-affordable-wi-fi-6-routers-like-the-zte-zxhn-e1600-and-h3601-not-support-openwrt/195814',
    note: 'Lista ZX279128R y MT7915DA + MT7975D para un "H3601". Puede ser otro modelo o revisión.',
  },
  dtsZx279128: {
    id: 'dtsZx279128',
    title: 'Foro de OpenWrt: device tree de un equipo con ZX279128R (STRONG 4G+ROUTER1200)',
    url: 'https://forum.openwrt.org/t/openwrt-support-for-strong-4g-router1200/201056',
    note: 'Otro equipo con la misma familia de SoC: consola en serial0 a 115200n8 y núcleos Cortex-A9.',
  },
  zte: {
    id: 'zte',
    title: 'Página de producto de ZTE: ZXHN H3601P',
    url: 'https://www.zte.com.cn/global/home_and_enterprise/smart_home/zxhn_h3601p.html',
    note: 'AX3000 doble banda Wi-Fi 6, 160 MHz en 5 GHz. No detalla chips.',
  },
};

/**
 * Cada campo: valor esperado, alternativas conocidas, cómo detectarlo en el log y fuentes.
 * `match` recibe el valor extraído del log y devuelve true/false.
 */
export const EXPECTED = [
  {
    key: 'soc', label: 'SoC', expected: 'ZX279128S', alternatives: ['ZX279128R'],
    sources: ['resumen', 'foroOpenwrt'],
    match: (v) => /zx279128s/i.test(v),
    matchAlt: (v) => /zx279128/i.test(v),
  },
  {
    key: 'cpu', label: 'CPU', expected: '2 × ARM Cortex-A9', alternatives: [],
    sources: ['resumen', 'dtsZx279128'],
    match: (v) => /cortex-?a9|armv7/i.test(v),
  },
  {
    key: 'ram', label: 'RAM', expected: '256 MiB', alternatives: [],
    sources: ['resumen'],
    match: (v, parsed) => parsed.ramMiB != null && Math.abs(parsed.ramMiB - 256) <= 32,
  },
  {
    key: 'flash', label: 'Flash', expected: 'SPI-NAND Winbond W25N02KV, 256 MiB', alternatives: [],
    sources: ['resumen'],
    match: (v) => /w25n02/i.test(v),
    matchAlt: (v) => /w25n|winbond|spi[-_ ]?nand/i.test(v),
  },
  {
    key: 'wifi', label: 'Wi-Fi', expected: 'MediaTek MT7916 (driver mt76)', alternatives: ['MT7915DA + MT7975D'],
    sources: ['resumen', 'foroOpenwrt'],
    match: (v) => /mt7916|7906/i.test(v),
    matchAlt: (v) => /mt79\d\d|mt76/i.test(v),
  },
  {
    key: 'uart', label: 'Consola', expected: '115200 8N1', alternatives: [],
    sources: ['resumen', 'dtsZx279128'],
    match: (v) => /115200/.test(v),
  },
];

/** Tamaño de la flash esperado, para chequeos de dumps y particiones. A confirmar. */
export const EXPECTED_FLASH_BYTES = 256 * 1024 * 1024;

/** Geometría publicada por Winbond para W25N02KV (2 Gbit): a confirmar con el datasheet y la placa. */
export const EXPECTED_GEOMETRY = { pageSize: 2048, oobSize: 128, pagesPerBlock: 64, blocks: 2048, status: 'a-confirmar' };
