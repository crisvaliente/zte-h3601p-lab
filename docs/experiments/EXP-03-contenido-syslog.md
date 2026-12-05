# EXP-03 · Contenido y periodicidad Syslog

Estado: análisis local parcial de captura histórica; contadores finales de procedencia externa. Fecha dentro del 3–5 de diciembre de 2026, sin día/zona horaria corroborados. Contexto: [condiciones compartidas](README.md#contexto-compartido-reportado).

## Pregunta y método

¿Qué comportamiento interno aparece en los mensajes? Se revisó localmente E-03-LOCAL mediante conteo de cabeceras de paquetes, búsqueda de términos y diferencias entre horas de captura. No se interactuó con el equipo durante el análisis.

La captura observa tráfico bajo una configuración previamente intervenida. No constan comando de adquisición, interfaz, filtro, herramienta/versión, estado inicial/final ni restauración. Las horas siguientes son del texto de captura; no prueban reloj sincronizado con el router.

## Observaciones verificadas sobre E-03-LOCAL

- **91 registros de paquetes**, todos desde `192.168.1.1` hacia `192.168.1.2`, UDP destino 514. No convertir automáticamente paquetes en número de eventos internos.
- Ventana de cabeceras: `15:36:44.615417`–`15:37:29.359163`.
- Referencias a `session_mgr.lua`, `OssHadbgScanTimer`, `OssHadbgScanWork`, `jiffies`, `Non1905Neighbor`, `OssEventListCallChain`, DHCP, WLAN y `1905`.
- Cinco apariciones de Timer y cinco de Work. Cuatro intervalos por rutina: Timer **10,020148–10,020464 s**; Work **10,020217–10,020546 s**, usando las horas de los paquetes asociados.
- Presencia de `wlan5g0` y `AssocRate=433000`; unidad desconocida.
- No se encontraron los términos RSSI, SNR ni CSI. Eso limita esta captura; no demuestra ausencia de capacidad en el equipo.

## Evidencia externa e interpretación

**E-03-EXTERNA:** Cristian informa que ChatGPT conserva el original con contadores finales: 91 paquetes Syslog y **cero paquetes descartados por el kernel**. El archivo local no contiene ese contador; no se afirma identidad byte a byte entre ambas versiones. Tampoco se verificó que cubran la misma ventana temporal: los 91 registros locales y los 91 paquetes reportados externamente se mantienen como comprobaciones de procedencia distinta, sin sumar ni equiparar sus contadores.

Los mensajes son compatibles con actividad de máquinas de estados, WLAN, gestión DHCP y topología IEEE 1905. Son indicios de comportamiento de software, no prueba completa de arquitectura ni conformidad del protocolo. Los nombres Timer/Work y su periodicidad **no demuestran escaneo RF**.

## Pendientes

Completar metadatos de adquisición, relacionar versiones mediante un manifiesto privado y contrastar hipótesis con evidencia funcional independiente antes de atribuir funciones RF. No se autoriza una nueva captura. Ver [H-03 y H-04](../HIPOTESIS.md) e [inventario](../evidence/README.md).
