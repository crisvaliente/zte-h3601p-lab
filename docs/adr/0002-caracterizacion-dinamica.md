# ADR 0002 · Caracterización dinámica complementaria

- Fecha: 2026-12-05
- Estado: aceptada para organización documental; no autoriza nuevos experimentos

## Contexto

El [ADR 0001](0001-alcance-v0.md) registra la preparación de la v0 antes de disponer del equipo. Ese contexto histórico se conserva literalmente. La inspección posterior contradice el perfil de flash; los experimentos de red y Syslog aportan otra clase de evidencia, sin sustituir UART ni backups NAND.

## Decisión

1. Mantener G0–G3 y el motor sin cambios. Ningún resultado HTTP/Syslog cierra por equivalencia un gate físico.
2. Incorporar una trayectoria dinámica no invasiva con registros de experimentos, inventario de evidencia y registro de hipótesis.
3. Distinguir observación pasiva de intervenciones operativas como Debug, destino Syslog o reconexiones. Registrar efectos, configuración anterior y restauración; no asumir que cambiar una opción de GUI sea incapaz de persistir configuración.
4. Mantener originales privados y publicar únicamente derivados revisados, con procedencia y límites explícitos. Lo reportado externamente no se presenta como verificado localmente.
5. Conservar historia y resultados negativos; enlazar un estado actual en lugar de reescribir decisiones pasadas.

## Consecuencias

Se puede acumular conocimiento sobre comportamiento observable sin prometer CSI ni identificar escaneos RF por el nombre de una rutina. La reproducción completa de EXP-01–03 queda pendiente de sus metadatos faltantes.

Esta decisión no autoriza conexiones al dispositivo, nuevos ensayos, escritura NAND, firmware, restablecimientos ni publicación. La corrección del perfil del motor requiere otra etapa, con especificaciones verificadas y pruebas.
