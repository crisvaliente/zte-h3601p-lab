# Experimentos de caracterización dinámica

Estos registros reconstruyen trabajo realizado entre el 3 y el 5 de diciembre de 2026. **No son protocolos completamente reproducibles todavía:** las fechas/horas exactas por experimento, versiones de herramientas, comandos completos y configuración anterior/restaurada no fueron aportados. No completar esos campos por suposición.

| Registro | Pregunta | Tipo |
|---|---|---|
| [EXP-01](EXP-01-registro-local.md) | ¿Qué eventos expone el registro local en Debug? | Intervención no invasiva y observación |
| [EXP-02](EXP-02-transporte-syslog.md) | ¿Llega Syslog remoto por UDP 514? | Configuración de transporte y captura |
| [EXP-03](EXP-03-contenido-syslog.md) | ¿Qué comportamiento aparece en los mensajes? | Observación de tráfico bajo configuración previa |

## Reproducir sin sobrerinterpretar

Antes de cualquier ensayo, obtener autorización y completar la [plantilla](TEMPLATE.md). El procedimiento histórico incompleto no es una orden para repetirlo. Esta fase documental no incluye interacción con el dispositivo.

- Registrar estados inicial/final y cualquier cambio en GUI, clientes o conectividad.
- Identificar reloj de captura y reloj del equipo; no asumir sincronización ni fechas correctas.
- Registrar filtro, interfaz, duración y contadores finales. Separar paquetes capturados, paquetes Syslog, recibidos por filtro y descartados por kernel.
- Un contador de descartes cero no demuestra ausencia de pérdidas de extremo a extremo en UDP.
- No interpretar Syslog mediante el analizador de bootlog como si fuera una UART real.
- Registrar resultados negativos como límites del método y de la ventana observada.

## Contexto compartido reportado

ZTE `192.168.1.1`, Ubuntu `192.168.1.2`, Ethernet directo sin WAN. Hardware V9.0.5, firmware V9.0.0P1_ANTEL, boot V1.0.0, modo Agente. Acceso HTTP autenticado reportado, privilegios sin determinar. Estas condiciones no fueron reproducidas durante la reorganización.

Fuentes y privacidad: [inventario de evidencia](../evidence/README.md). Estado general: [ESTADO-ACTUAL](../ESTADO-ACTUAL.md).
