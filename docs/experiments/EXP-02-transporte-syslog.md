# EXP-02 · Transporte Syslog remoto

Estado: ejecutado según reporte externo; pendiente de corroboración local del original. Fecha dentro del 3–5 de diciembre de 2026; día/hora exactos pendientes. Contexto: [condiciones compartidas](README.md#contexto-compartido-reportado).

## Pregunta y método histórico

¿Llega Syslog remoto desde el ZTE a Ubuntu por UDP 514? Se reporta configuración del envío y captura en la red Ethernet directa, sin WAN: ZTE `192.168.1.1` → Ubuntu `192.168.1.2`, UDP destino 514.

Configurar destino/nivel Syslog es intervención no invasiva. No constan aquí comando exacto, herramienta/versión, interfaz, filtro, duración, configuración anterior ni restauración; no inventarlos.

## Resultados y procedencia

- **E-02-EXTERNA:** Cristian informa que ChatGPT dispone de la captura original y sus contadores finales.
- **Reportado externamente:** transporte Syslog UDP 514 confirmado; **221 paquetes totales, incluyendo otros protocolos**; **cero paquetes descartados por el kernel**.
- `~/zte-syslog-exp02.txt` no estaba disponible en la ruta local indicada durante la auditoría. Ni el contenido ni los contadores se verificaron localmente.

## Interpretación y límites

El resultado reportado respalda recepción de Syslog, no 221 mensajes Syslog ni entrega completa de todos los datagramas emitidos. No confundir paquetes totales, mensajes y contadores del filtro. Los demás contadores finales no están transcritos aquí.

Antes de repetir, completar el procedimiento y criterio de éxito: recepción atribuible al emisor esperado, separando tráfico Syslog del resto y conservando todos los contadores. No se realiza esa prueba en esta etapa. Ver [inventario](../evidence/README.md).
