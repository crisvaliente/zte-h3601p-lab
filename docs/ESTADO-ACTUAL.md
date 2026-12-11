# Estado del laboratorio ZTE

Corte documental: 11 de diciembre de 2026. Primera etapa de instrumentación y caracterización observacional cerrada; entrega y verificaciones registradas en el checkpoint. No demuestra factibilidad CSI. Este laboratorio de JUMP LAB busca conocimiento técnico acumulativo, reproducible y útil para la autonomía tecnológica y científica; obtener acceso al equipo no es un fin suficiente.

## Leer primero

1. Este estado resume qué sabemos y qué falta.
2. La [bitácora](BITACORA-2026-12-03-05.md) conserva la secuencia histórica.
3. Los [experimentos](experiments/README.md) separan resultados y procedencia.
4. Las [limitaciones](LIMITACIONES.md) condicionan el uso de la herramienta.

## Cómo interpretar la evidencia

- **Observación documentada:** lectura física o resultado registrado, con su fuente; no implica que se haya repetido en esta consolidación.
- **Verificado localmente:** comprobación sobre un artefacto disponible durante la auditoría, limitada a su contenido.
- **Reportado externamente:** comunicado por Cristian o ChatGPT, sin corroboración local del original correspondiente.
- **Inferencia / hipótesis:** interpretación o explicación por contrastar; ver [HIPOTESIS](HIPOTESIS.md).
- **Pendiente:** no hay evidencia suficiente. No equivale a ausencia de capacidad.

## Equipo y acceso

| Tema | Estado y procedencia |
|---|---|
| MT7916AN y MT7976DN | Inscripciones documentadas en la inspección física; funciones y conexiones no verificadas |
| Flash | Inscripción Spansion S34ML01G200TF100; contradice el perfil Winbond implementado |
| SoC principal, RAM, UART, geometría NAND | Pendientes; no inferirlos de los chips identificados |
| Hardware V9.0.5; firmware V9.0.0P1_ANTEL; boot V1.0.0; modo Agente | Reportados por Cristian; el firmware también figura en la bitácora histórica; la auditoría del archivo HTTP no corrobora estas cadenas |
| Acceso HTTP autenticado | Reportado posteriormente por Cristian; alcance de privilegios desconocido. Un HTTP 200 no prueba autenticación, administración ni root |
| Red experimental | Ethernet directo Ubuntu–ZTE, sin WAN, según reporte; no confundir con la puesta en marcha Wi-Fi anterior |

El perfil Winbond W25N02KV y su geometría son supuestos históricos del software. **No usarlo para interpretar lecturas reales de la Spansion.** El motor queda intacto; verificar datasheet, interfaz, método de lectura y pruebas será otra etapa autorizada.

## Resultados y límites

| Experimento | Resultado | Límite |
|---|---|---|
| [EXP-01](experiments/EXP-01-registro-local.md) | Debug, DHCP y asociación/desconexión WLAN; `wlan5g0`, `AssocRate=433000` | Unidad de tasa no verificada; no convertir a Mbps |
| [EXP-02](experiments/EXP-02-transporte-syslog.md) | Syslog remoto UDP 514; 221 paquetes totales multiprotocolo | Captura no disponible localmente; no son 221 paquetes Syslog |
| [EXP-03](experiments/EXP-03-contenido-syslog.md) | 91 registros UDP 514; rutina periódica de unos 10,02 s | No demuestra escaneo RF; no se encontraron términos RSSI/SNR/CSI en el archivo local |
| [EXP-04/05](experiments/EXP-04-05-resultados.md) | Adquisición/análisis físicos: 269/370 paquetes, Timer/Work cerca de 10,020 s; marcadores de confirmación humana | Comparación observacional, no causal ni RF; 373 recibidos por filtro no equivalen a 370 capturados en EXP-05 |

Cristian informa que ChatGPT conserva las capturas originales de EXP-02 y EXP-03 con sus contadores finales: **cero paquetes descartados por el kernel en ambos**. Esa evidencia tiene procedencia externa; no fue verificada localmente. Cero descartes del kernel tampoco demuestra entrega íntegra de todos los datagramas UDP emitidos.

## Gates y trayectorias

Los criterios G0–G3 de `src/engine/gates.js` y el [ADR 0001](adr/0001-alcance-v0.md) se preservan. **G0–G3 siguen abiertos: no se declara PASS físico de gates.** La validación física EXP-04/05 sólo corresponde a adquisición, análisis y comparación observacional.

| Gate | Evidencia todavía necesaria |
|---|---|
| G0 | Completar su checklist de identificación, alimentación, puertos y exterior |
| G1 | Completar identificación requerida, especialmente SoC/RAM, y resolver el perfil contradictorio |
| G2 | Dos logs UART completos reales e identificación de particiones/calibración |
| G3 | Dos lecturas NAND completas independientes, comparación, calibración y copias/hashes según criterios originales |

La trayectoria dinámica no invasiva complementa UART/NAND; no cierra sus gates ni habilita escritura. Activar Debug, configurar Syslog y provocar reconexiones son **intervenciones no invasivas**, no observación puramente pasiva. Ver [ADR 0002](adr/0002-caracterizacion-dinamica.md).

## Próximo paso

PR #3 mergeado por autorización posterior: `ce14a6220c428a969f1351d87cbddc5c5f8ce7ab`, tras CI `47676868726` SUCCESS sobre `cac2f4d`; incluye ahora la suite Python antes de Playwright. Los checkpoints previos conservan sus decisiones históricas, no una prohibición vigente de ese merge. Build/UI locales habían fallado por dependencias ausentes; la CI del merge pasó motor, Python, build e interfaz.

[EXP-06, inventario GUI](experiments/EXP-06-inventario-gui.md): **serie finita real PASS reportada en Brave el 11 de diciembre**, siete muestras/seis intervalos, HTTP 200 AP5/RD2/canal 52. Span entre puntos medios: 60.00010000000149 s; incrementos RX/TX paquetes 151/93 y bytes 8840/7998. Medias ponderadas: 2.5166624722291506/1.5499974166709338 paquetes/s y 147.33308777818337/133.2997778337003 bytes/s. Son incrementos de contadores por tiempo del host, no throughput, tasas PHY, RF ni CSI. El primer intento STOP por cambio de visibilidad conserva cuatro muestras/tres intervalos como parcial separado; el segundo tuvo autorización humana explícita propia. [Checkpoint vigente EXP-06](../odd/checkpoints/exp06-2026-12-11.md), con ventanas, contadores y diferencias reconstruibles. Fuente: JSON del operador, no XML crudo ni captura de red independiente; verificación local aritmética. La adquisición puntual y preparación del [6 de diciembre](../odd/checkpoints/exp06-2026-12-06.md) permanecen históricas. Bloque revisado #3466 intacto; resultados #3483. No se demuestra tráfico exclusivo del celular ni atomicidad/frescura del firmware; no atribuir causas a diferencias entre contadores de distintas fechas. RSSI/SNR/MCS/CSI no encontrados en las respuestas examinadas. Sin colector permanente, exportación de cookies/credenciales, polling ni nuevas consultas. Próximo paso únicamente: definir una pregunta futura y obtener autorización explícita; no repetir automáticamente.

[MediaTek documenta una ruta CSI para MT7916](experiments/MT7916-CSI.md); compatibilidad con la pila ANTEL instalada desconocida. Sin cambios de firmware/configuración/credenciales ni nuevas capturas; G0–G3 siguen abiertos.

Completar metadatos históricos faltantes de EXP-01–03 sigue pendiente, sin modificar originales ni reinterpretar sus gates. La siguiente etapa requiere una pregunta y autorización nuevas.
