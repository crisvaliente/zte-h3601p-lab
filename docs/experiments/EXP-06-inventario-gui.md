# EXP-06: inventario de observabilidad del firmware actual

**Estado: protocolo preparado; sin observaciones nuevas del dispositivo todavía.** Se autorizó avanzar mediante la GUI existente y sus solicitudes legítimas, sin modificar firmware, configuración ni credenciales. G0–G3 permanecen abiertos.

## Pregunta y alcance

¿Qué información de radio y enlace expone el firmware instalado a través del acceso actual? Distinguir datos visibles, datos devueltos por las páginas examinadas e inferencias. El [soporte CSI documentado por MediaTek](MT7916-CSI.md) es contexto del fabricante, no un resultado de EXP-06.

Sesión manual acotada: hasta diez minutos y tres lecturas de una misma vista de estado, separadas aproximadamente quince segundos, sin reconexiones provocadas ni tráfico de prueba. Si hace falta ampliar el alcance o una operación no es claramente de consulta, detener esa operación y revisarla juntos.

## Condiciones y límites

- Confirmar con el operador el montaje actual, sin cambiar conexiones para ajustarlo al supuesto histórico Ethernet directo sin WAN. Usar el acceso habitual; no compartir credenciales.
- Mantener quieto y conectado el cliente experimental, si ya lo está; registrar su condición inicial sin forzarla.
- Solo páginas claramente de estado. No Guardar/Aplicar, escanear, reiniciar, exportar configuración, activar diagnósticos, cambiar Debug/Syslog ni habilitar CSI.
- No explorar endpoints ocultos, ejecutar JavaScript en consola, reproducir/editar solicitudes, usar Copy as cURL ni enviar peticiones personalizadas. GET no garantiza ausencia de efectos y POST no demuestra escritura: importa la función de la página.
- Sin PCAP, HAR, dumps ni descargas de respuestas completas. No guardar cookies, cabeceras de autorización, tokens, SSID, IP/MAC, serie ni identidad del operador/cliente. Un screenshot solo se comparte tras redacción.
- El agente no automatiza acceso al ZTE. El operador navega y comunica campos sanitizados; la guía avanza de a un paso.

## Secuencia guiada

1. Confirmar montaje y abrir la GUI habitual. Informar título de página y nombres de menús Estado/WLAN/Clientes/Diagnóstico, sin modificar opciones.
2. Elegir juntos una vista de estado disponible. Registrar etiquetas exactas, valores no identificantes, unidades y alcance: radio, AP, cliente o backhaul. No asumir privilegios por HTTP 200.
3. Solo si la vista no basta, abrir Herramientas de desarrollador → Red y observar las solicitudes que la navegación normal de esa misma página ya realiza. Inspeccionar método, ruta sanitizada sin secretos, tipo de contenido y nombres de campos en la respuesta; no reenviar. Si registrar la ruta expondría un identificador, reemplazarlo por un alias estable.
4. Para campos útiles, realizar tres lecturas de la misma vista con tiempos relativos. Indicar actualización automática, valor instantáneo/promedio/acumulado solo si está documentado por la interfaz. No inventar semántica ni unidad.
5. Cerrar la observación y registrar condición final, cobertura y límites. No declarar ausencia de capacidad fuera de las páginas y permisos examinados.

## Registro de observaciones

Pendiente de interacción humana. No completar por anticipado a partir de datasheets, código MediaTek ni experimentos anteriores.

| Campo buscado | Fuente GUI/solicitud y alcance | Valor/unidad y tres lecturas | Estado actual |
|---|---|---|---|
| Modelo, versión de hardware/firmware | Pendiente | Pendiente | No examinado en EXP-06 |
| Banda, canal y ancho efectivo/configurado | Pendiente | Pendiente | No examinado |
| RSSI y, si existe, SNR | Pendiente | Pendiente | No examinado |
| MCS, NSS, intervalo de guarda, tasas TX/RX | Pendiente | Pendiente | No examinado |
| Bytes/paquetes, reintentos, errores, duración del enlace | Pendiente | Pendiente | No examinado |
| Metadatos de driver/firmware de radio o interfaz CSI explícita | Pendiente | Pendiente | No examinado; no activar |

Un nombre de campo sin valor útil no prueba disponibilidad de la medición. No convertir AssocRate ni deducir MCS a partir de una tasa sin documentación suficiente. RSSI del cliente sobre el AP y RSSI medido por el AP sobre el cliente son observaciones diferentes.

## Criterio de cierre y decisiones

El resultado es un inventario con procedencia, unidades conocidas/desconocidas, repetibilidad y superficies examinadas. También es válido documentar que el acceso actual no muestra determinados campos; la conclusión será «no expuesto por las páginas y permisos examinados», no «el hardware no puede medirlo».

- **Observado:** únicamente lo comunicado/comprobado en esta sesión, con su fuente y límites.
- **Hipótesis:** interpretaciones separadas, con la prueba que faltaría.
- **Documentado por el fabricante:** referencias externas como MediaTek, sin trasladarlas al firmware ANTEL.

Si hay telemetría útil, diseñar después una medición controlada. Si no, proponer identificación de la pila mediante documentación/imagen oficial y eventualmente un plan UART específico. Ninguna de esas acciones se inicia automáticamente ni este experimento cierra gates.
