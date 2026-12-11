# Experimentos de caracterización dinámica

**Primera etapa de instrumentación y caracterización observacional cerrada:** ver [resultados EXP-04/05](EXP-04-05-resultados.md) y [checkpoint del 6 de diciembre](../../odd/checkpoints/exp04-exp05-2026-12-06.md). El checkpoint registra entrega y verificaciones; no implica factibilidad CSI ni cierre de G0–G3.

Los registros EXP-01–03 reconstruyen trabajo entre el 3 y el 5 de diciembre de 2026. **No son protocolos completamente reproducibles todavía:** faltan metadatos históricos. No completarlos por suposición. EXP-04/05 tiene condiciones, tiempos relativos y límites propios en el informe consolidado.

| Registro | Pregunta | Tipo |
|---|---|---|
| [EXP-01](EXP-01-registro-local.md) | ¿Qué eventos expone el registro local en Debug? | Intervención no invasiva y observación |
| [EXP-02](EXP-02-transporte-syslog.md) | ¿Llega Syslog remoto por UDP 514? | Configuración de transporte y captura |
| [EXP-03](EXP-03-contenido-syslog.md) | ¿Qué comportamiento aparece en los mensajes? | Observación de tráfico bajo configuración previa |
| [EXP-04/05](EXP-04-05-resultados.md) | ¿Funcionan adquisición y correlación temporal acotadas? | Línea base y desconexión/reconexión voluntaria; sin inferencia RF |
| [EXP-06](EXP-06-inventario-gui.md) | ¿Qué telemetría expone el firmware actual mediante la GUI? | Serie finita real PASS reportada el 11 de diciembre: siete muestras/seis intervalos; primer intento STOP parcial separado. Incrementos por tiempo del host, no PHY/RF/CSI |

Estado vigente de EXP-06: [checkpoint del 11 de diciembre](../../odd/checkpoints/exp06-2026-12-11.md), con ventanas, contadores y reconciliación. Fuente: JSON del operador, no XML crudo ni captura de red independiente. Bloque revisado #3466 intacto; resultados #3483. No hay colector permanente ni repetición automática; cualquier acción futura requiere pregunta y autorización nuevas. G0–G3 siguen abiertos.

Referencia primaria separada: [CSI para MT7916 en código oficial MediaTek](MT7916-CSI.md). No demuestra compatibilidad del firmware ANTEL.

## Reproducir sin sobrerinterpretar

Antes de cualquier ensayo, obtener autorización y completar la [plantilla](TEMPLATE.md). El procedimiento histórico incompleto no es una orden para repetirlo. Esta consolidación documental no incluye interacción con el dispositivo; no iniciar capturas automáticamente al reanudar.

- Registrar estados inicial/final y cualquier cambio en GUI, clientes o conectividad.
- Identificar reloj de captura y reloj del equipo; no asumir sincronización ni fechas correctas.
- Registrar filtro, interfaz, duración y contadores finales. Separar paquetes capturados, paquetes Syslog, recibidos por filtro y descartados por kernel.
- Un contador de descartes cero no demuestra ausencia de pérdidas de extremo a extremo en UDP.
- No interpretar Syslog mediante el analizador de bootlog como si fuera una UART real.
- Registrar resultados negativos como límites del método y de la ventana observada.

## Contexto compartido reportado

ZTE `192.168.1.1`, Ubuntu `192.168.1.2`, Ethernet directo sin WAN. Hardware V9.0.5, firmware V9.0.0P1_ANTEL, boot V1.0.0, modo Agente. Acceso HTTP autenticado reportado, privilegios sin determinar. Estas condiciones no fueron reproducidas durante la reorganización.

Fuentes y privacidad: [inventario de evidencia](../evidence/README.md). Estado general: [ESTADO-ACTUAL](../ESTADO-ACTUAL.md).
