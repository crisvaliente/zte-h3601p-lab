// Gates G0–G3. Cada gate tiene pasos y criterios de PASS. La app registra lo que Cristian
// marca y la evidencia que anota; nunca decide sola que un gate pasó.

export const GATES = [
  {
    id: 'G0', title: 'Documentar el equipo por fuera',
    goal: 'Saber exactamente qué equipo tengo antes de abrirlo.',
    steps: [
      'Fotografiar la etiqueta completa: modelo, versión de hardware, versión de firmware si figura.',
      'Anotar la fuente original (tensión y corriente) y los puertos.',
      'Fotografiar los tornillos, clips y patas de goma antes de tocar nada.',
      'Ocultar el número de serie y las claves de la etiqueta antes de compartir las fotos.',
    ],
    criteria: [
      'La versión de hardware está anotada y se lee en una foto.',
      'Está anotado si es V9 o no. Si no lo es, el perfil esperado de esta herramienta no aplica.',
    ],
  },
  {
    id: 'G1', title: 'Abrir e identificar los chips',
    goal: 'Confirmar con mis ojos qué SoC, RAM, flash y Wi-Fi tiene la placa.',
    steps: [
      'Abrir con una púa o tarjeta plástica, sin palanca de metal. Ir despacio con los clips.',
      'Fotografiar las dos caras de la placa con buena luz, enteras y de cerca.',
      'Leer y anotar las marcas del SoC, la RAM, la flash y el chip Wi-Fi (puede haber blindajes encima).',
      'Ubicar candidatos a UART: grupos de 3 o 4 pads o agujeros cerca del SoC.',
      'Comparar lo que leí con el perfil esperado (pestaña Log → Perfil esperado).',
    ],
    criteria: [
      'Las marcas de los cuatro chips están anotadas, cada una con su foto.',
      'Cada campo del perfil esperado quedó como confirmado o como distinto.',
    ],
  },
  {
    id: 'G2', title: 'UART y log de arranque',
    goal: 'Tener un log completo del arranque, del encendido al final del kernel.',
    steps: [
      'Con el equipo apagado, buscar GND con el multímetro en continuidad contra un blindaje o el negativo de la fuente.',
      'Con el equipo encendido, medir los pads: TX suele fluctuar durante el arranque; VCC queda fijo en 3,3 V.',
      'Usar un adaptador USB-UART de 3,3 V. Conectar solo GND, TX del equipo → RX del adaptador y RX del equipo → TX del adaptador. No conectar VCC.',
      'Abrir la terminal a 115200 8N1 y guardar la salida en un archivo desde antes de encender.',
      'Encender y dejar que arranque del todo. Repetir una vez para tener dos logs.',
      'Pegar el log en la pestaña Log y revisar el análisis.',
    ],
    criteria: [
      'Hay un log completo guardado en archivo, sin texto ilegible.',
      'El análisis encuentra la tabla de particiones y la partición de calibración.',
    ],
  },
  {
    id: 'G3', title: 'Backup completo de la NAND',
    goal: 'Tener dos copias idénticas de toda la flash antes de cambiar cualquier cosa.',
    steps: [
      'Elegir el método de lectura y anotarlo (desde el bootloader, desde el sistema original o con un programador externo).',
      'Hacer dos lecturas completas e independientes de la flash.',
      'Anotar si el método incluye el área OOB/spare o no.',
      'Cargar los dos dumps en la pestaña Dumps, con la tabla de particiones del log.',
      'Guardar los dumps y sus SHA-256 en dos lugares distintos (por ejemplo, disco y nube).',
    ],
    criteria: [
      'Los dos dumps tienen el mismo SHA-256 o solo difieren en posibles bitflips explicados.',
      'La partición de calibración Wi-Fi no está vacía y es idéntica en las dos lecturas.',
      'Las copias y sus hashes están guardados en dos lugares.',
    ],
  },
];

export function emptyState() {
  const s = { version: 1, gates: {} };
  for (const g of GATES) s.gates[g.id] = { steps: g.steps.map(() => false), criteria: g.criteria.map(() => false), notes: '', pass: false, passDate: null };
  return s;
}

/** Une un estado guardado con la definición actual (por si cambian los pasos). */
export function mergeState(saved) {
  const base = emptyState();
  if (!saved || typeof saved !== 'object' || !saved.gates) return base;
  for (const g of GATES) {
    const sg = saved.gates[g.id];
    if (!sg) continue;
    const b = base.gates[g.id];
    b.steps = b.steps.map((_, i) => !!(sg.steps && sg.steps[i]));
    b.criteria = b.criteria.map((_, i) => !!(sg.criteria && sg.criteria[i]));
    b.notes = typeof sg.notes === 'string' ? sg.notes : '';
    b.pass = !!sg.pass;
    b.passDate = typeof sg.passDate === 'string' ? sg.passDate : null;
  }
  return base;
}

/** Advertencias al marcar PASS a mano: no bloquean, informan. */
export function passWarnings(state, id) {
  const g = state.gates[id];
  const w = [];
  const idx = GATES.findIndex((x) => x.id === id);
  if (g.criteria.some((c) => !c)) w.push('Hay criterios sin marcar.');
  if (!g.notes.trim()) w.push('No hay evidencia anotada.');
  if (idx > 0 && !state.gates[GATES[idx - 1].id].pass) w.push(`${GATES[idx - 1].id} todavía no tiene PASS.`);
  return w;
}
