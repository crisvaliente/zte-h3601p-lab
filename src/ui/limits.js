import { h, add } from './dom.js';

const SECTIONS = [
  ['Qué es real', [
    'El SHA-256 de tus archivos: implementación propia validada con los vectores del NIST y comparada contra la de Node.',
    'Las diferencias byte a byte y bit a bit entre los dos dumps, con su offset.',
    'Lo que el analizador extrae del log que pegues, siempre con la línea de la que salió.',
  ]],
  ['Qué es supuesto', [
    'Todo el perfil "esperado" del H3601P V9. La fuente original (wmemcmp/h3601p) aparece vacía y otra fuente del foro de OpenWrt menciona ZX279128R + MT7915DA para un H3601. Nada está confirmado.',
    'La geometría de la W25N02KV (2048 + 128 bytes por página, bloques de 128 KiB) es la que publica Winbond; falta verlo en tu placa y en tu log.',
    'La partición de calibración se reconoce por el nombre (wifi, factory, art…). Si se llama distinto, hay que escribirla a mano.',
    '"Posible bitflip" es una heurística: 4 bits o menos distintos en un bloque. No reemplaza una tercera lectura.',
    'El log de ejemplo es sintético y está escrito a mano. No sale de ningún equipo real.',
  ]],
  ['Qué no hace', [
    'No escribe en la NAND, no flashea y no da instrucciones para hacerlo. G4 en adelante quedan fuera.',
    'No se conecta a la UART ni a ningún hardware. El log se pega o se abre desde un archivo.',
    'No interpreta UBI, squashfs ni sistemas de archivos dentro de las particiones.',
    'No corrige ECC ni sabe qué bytes del área OOB son ECC y cuáles son marcas de bloque malo.',
    'No decide el PASS de ningún gate.',
    'El ocultado de identificadores es de buena fe: puede dejar pasar algún dato. Revisá antes de publicar.',
  ]],
];

export function renderLimits(root) {
  add(root, 
    h('p', { class: 'lead' }, 'Qué podés creerle a esta herramienta y qué no.'),
    ...SECTIONS.map(([title, items]) => h('section', { class: 'card' }, h('h3', {}, title), h('ul', {}, items.map((i) => h('li', {}, i))))),
    h('p', { class: 'hint' }, 'Regla de JUMP LAB: PASS solo si se demuestra en hardware real.'),
  );
}
