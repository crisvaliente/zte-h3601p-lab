# EXP-04/05 · Resultados de instrumentación y caracterización

**Adquisición y análisis existentes validados sobre dos sesiones completas.**
EXP-04 registró 269 paquetes y EXP-05, 370; la cadencia Timer/Work permaneció
cerca de 10,020 s durante las acciones humanas. Es una comparación observacional,
no una medición RF ni demostración de causalidad o factibilidad de CSI.
Se cierra esta primera etapa experimental; **G0–G3 siguen abiertos**.
El estado de entrega y verificación se registra en el checkpoint de cierre.

## Pregunta, condiciones y protocolo

¿Permiten los instrumentos adquirir una línea base y contrastarla con una
secuencia voluntaria de desconexión/reconexión del cliente, sin alterar firmware?
El criterio operativo fue obtener sesiones completas, integridad verificable,
agregados analizables y marcadores interpretables, no un resultado RF positivo.

- Ethernet directo Ubuntu–ZTE, sin WAN; cliente Wi-Fi experimental en EXP-05.
- Confirmación humana: Debug, registros locales de sistema/seguridad desactivados,
  Syslog remoto habilitado; sin cambios de configuración durante estos ensayos.
- Preflight listo; Python 3.14.4 sin privilegios. Autenticación humana en terminal;
  elevación acotada al backend timeout/tcpdump, sin promiscuidad.
- Filtro UDP exacto origen ZTE/destino colector, puerto 514; máximo por sesión:
  300 s, 2000 paquetes, snaplen 65535. No se alcanzó el límite de paquetes.
- EXP-04: línea base sin estímulos. EXP-05: cliente inicialmente conectado,
  desconexión y reconexión voluntarias confirmadas, luego observación `recovery`.
- Plan EXP-05: unos 45 s iniciales y 45 s desconectado; observación posterior
  prevista de 30 s. Las confirmaciones reales no respetaron exactamente ese plan.
- Parada por timeout; ambos manifiestos completos con backend 124 esperado.
  Análisis sólo después del cierre; sin funciones nuevas ni corrección de originales.

## Referencia temporal e incertidumbre

Los timestamps de adquisición de Ubuntu son la referencia; el reloj original
del ZTE se conservó sin cambios. No se infiere sincronización entre ambos.
Aquí sólo se publican tiempos relativos al inicio de cada sesión.

| Marca EXP-05 | Offset monótono (s) |
|---|---:|
| `baseline` | 1,764422513 |
| `disconnected` | 67,175721908 |
| `reconnected` | 151,452632136 |
| `recovery` | 186,909960248 |

Las marcas registran confirmaciones del operador, no el instante exacto de la
acción ni el estado real del enlace. La primera ventana puede contener demora
de acción/confirmación: no se garantiza conexión durante toda ella.
Entre confirmaciones transcurrieron 84,28 s, no los 45 s previstos;
`recovery` llegó 35,46 s después de `reconnected`, no prueba estabilidad.
El chequeo muestreado UTC/monótono difirió como máximo 12,505 microsegundos;
no excluye ajustes transitorios del reloj fuera de las muestras.

## Agregados observados

| Medida | EXP-04 | EXP-05 |
|---|---:|---:|
| Duración de adquisición (s) | 300,055403 | 300,043329 |
| Registros / UDP seleccionados | 269 / 269 | 370 / 370 |
| Paquetes/minuto | 53,7901 | 73,9893 |
| Capturados / recibidos por filtro / descartados kernel | 269 / 269 / 0 | 370 / 373 / 0 |
| Skips del parser, todas las categorías | 0 | 0 |

La tasa aumentó 37,6 % entre estas dos sesiones: descripción, no efecto causal.
Los contadores del kernel provienen del manifiesto/backend, no de una medición
independiente. **373 recibidos no equivale a 370 capturados**; no se explica
esa diferencia con estos agregados. Cero descartes kernel no garantiza entrega
UDP extremo a extremo ni completitud respecto de lo emitido por el ZTE.

| Token allowlist (conteo textual) | EXP-04 | EXP-05 |
|---|---:|---:|
| `OssHadbgScanTimer` / `OssHadbgScanWork` | 30 / 30 | 29 / 29 |
| `jiffies` | 60 | 58 |
| `Non1905Neighbor` | 10 | 12 |
| `OssEventListCallChain` | 1 | 2 |
| `wlan5g0` | 0 | 16 |
| `session_mgr.lua` / `AssocRate=` | 0 / 0 | 1 / 1 |
| `RSSI` / `SNR` / `CSI` | 0 / 0 / 0 | 0 / 0 / 0 |

Son conteos de presencia textual, no magnitudes físicas ni eventos independientes.
No se interpreta la unidad de `AssocRate=`. Cero términos RSSI/SNR/CSI limita
esta ventana y este método; no demuestra ausencia de capacidades del equipo.

## Ventanas y cadencia frente a las acciones

Ventanas delimitadas por confirmaciones, duraciones calculadas con UTC de Ubuntu:

| Ventana EXP-05 | Duración (s) | Paquetes | Paquetes/min |
|---|---:|---:|---:|
| Inicio → `disconnected` | 67,175727 | 101 | 90,2112 |
| `disconnected` → `reconnected` | 84,276911 | 107 | 76,1774 |
| `reconnected` → `recovery` | 35,457325 | 46 | 77,8401 |
| `recovery` → fin | 113,133366 | 116 | 61,5203 |

Las cuatro ventanas suman 370 paquetes; sus tokens concilian con el total.
Las dos presencias singulares de `session_mgr.lua` y `AssocRate=` quedaron entre
confirmaciones de desconexión/reconexión: no se asignan a una acción exacta.

| Intervalos Timer / Work | EXP-04 | EXP-05 |
|---|---:|---:|
| Cantidad por token | 29 / 29 | 28 / 28 |
| Mediana (s) | 10,020324 / 10,020298 | 10,020268 / 10,0202545 |
| Rango Timer (s) | 10,019716–10,020745 | 10,020014–10,020504 |
| Rango Work (s) | 10,019617–10,020773 | 10,019539–10,020838 |
| Timestamps hacia atrás | 0 / 0 | 0 / 0 |

Los intervalos que cruzan las transiciones fueron de unos 10,020 s según la
verificación registrada. No hubo interrupción conspicua de esta rutina;
ello no prueba escaneo RF, calidad de enlace ni ausencia de otros cambios.

## Procedencia, integridad y privacidad

Fuentes privadas: `analysis.json` de `capturas/exp04-baseline-03` y
`capturas/exp05-client`, más `comparison.json` de esta última sesión.
La comparación es un derivado ad hoc, no una funcionalidad nueva del instrumento.
El registro verificado consta en el [plan, Log L20–L28](../../odd/tasks/exp04-exp05-instruments.md#log).

EXP-04 tuvo dos intentos previos preservados: el primero falló por autenticación
privilegiada y dejó PCAP vacío; el segundo fue interrumpido/cerrado por el operador,
con captura parcial y sin metadatos finales. El analizador rechazó ese segundo
intento. Ninguno cuenta como línea base ni como silencio del dispositivo;
no se repararon, completaron ni sobrescribieron para convertirlos en evidencia válida.

La verificación experimental registrada comprobó hashes/bytes contra manifiestos,
11 artefactos preexistentes intactos, directorios 0700/archivos 0600 y ausencia
de symlinks. El análisis de ambas sesiones terminó con exit 0 y stderr vacío.
Esto respalda integridad respecto del manifiesto, no verdad física o completitud.
Esta consolidación sólo leyó agregados: no repitió la inspección de PCAP o stderr.

Transformaciones públicas: selección de tokens allowlist, conteos/tasas,
intervalos y sustitución de tiempos absolutos por relativos. Se omiten payloads,
MAC/BSSID, IP, SSID, seriales, credenciales, nombres de usuario/host, identificadores
de dispositivos y trazas UTC exactas. No se publican hashes ni rutas absolutas.
Los originales quedan privados e ignorados por Git: cuarentena local no equivale
a cifrado ni backup externo. Ver [política de custodia](../evidence/README.md).

## Cierre, revisión y siguiente etapa

Observación: los instrumentos existentes funcionaron sobre sesiones físicas y
permitieron una comparación temporal acotada. Inferencia limitada: esta vía sirve
para caracterización de Syslog; aún no permite resolver factibilidad de CSI.
G0, G1, G2 y G3 permanecen abiertos; motor, ADR, firmware y evidencia histórica intactos.

Revisar primero tablas contra agregados, luego incertidumbre temporal y privacidad,
y finalmente [estado](../ESTADO-ACTUAL.md) y [checkpoint de cierre](../../odd/checkpoints/exp04-exp05-2026-12-06.md).
Quedan fuera de alcance RF/causalidad, UART/NAND, cierre de gates y nuevas funciones.
Los avisos Python ≥3.11, Ctrl-C incompleto y marcador parcial por disco lleno
siguen como trabajo futuro separado, sin arreglos en esta unidad.
Controles locales de cierre observados: Python 32/32 (15,200 s) y npm
37/37, ambos exit 0. Build local: exit 1, `ERR_MODULE_NOT_FOUND` de `esbuild`
(sin `node_modules`); UI local: exit 1, `ModuleNotFoundError` de `playwright`.
Son fallos del entorno local, no de captura EXP-04/05; no se instalaron dependencias
ni se reintentaron aquí. La evidencia de build/UI remoto debe corresponder al
HEAD publicado exacto; consultar el checkpoint y los checks del PR #3, sin merge.
**Al reanudar no iniciar capturas automáticamente**: cualquier nuevo ensayo
requiere alcance y autorización humana nuevos.
