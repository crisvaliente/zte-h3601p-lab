# EXP-01 · Registro local en Debug

Estado: ejecutado según reporte de Cristian; reconstrucción documental parcial. Fecha dentro del 3–5 de diciembre de 2026; día/hora exactos no registrados aquí. Contexto: [condiciones compartidas](README.md#contexto-compartido-reportado).

## Pregunta y método histórico

¿Qué eventos expone el registro local? Se reporta activación del nivel Debug y captura de DHCP, asociación y desconexión Wi-Fi. Activar Debug y provocar eventos son intervenciones no invasivas; no observación puramente pasiva.

No se dispone del recorrido exacto de GUI, configuración anterior, secuencia de clientes, duración ni exportación original específica de EXP-01. No reconstruir esos pasos como si se hubieran registrado.

## Resultados y procedencia

- **Reportado por Cristian:** eventos DHCP y asociación/desconexión WLAN; interfaz `wlan5g0`; campo `AssocRate=433000`.
- **Corroboración limitada en otra captura:** E-03-LOCAL también contiene esa interfaz y campo; esto no reemplaza la evidencia original de EXP-01 ni demuestra que proceda de la misma sesión.
- **Pendiente:** unidad de `AssocRate`; no convertir a Mbps ni interpretar como rendimiento medido.

## Límites y reproducción pendiente

Completar fecha/relojes, versión de herramientas, ruta de configuración, estado inicial/final, estímulos y fuente original. Registrar si se restauró el nivel de log; actualmente se desconoce. Debug podría aumentar volumen de mensajes y exposición de identificadores.

Este resultado no identifica arquitectura RF, privilegios ni soporte CSI. Ver [H-04](../HIPOTESIS.md) y [custodia de evidencia](../evidence/README.md).
