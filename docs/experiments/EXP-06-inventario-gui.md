# EXP-06: inventario de observabilidad del firmware actual

**Estado: inventario manual reportado por el operador; prueba automatizada puntual pendiente.** La GUI expone XML con canales y contadores crecientes de paquetes/bytes. No se registraron intervalos exactos ni se verificó aquí una respuesta cruda. Sin cambios de firmware, configuración ni credenciales. G0–G3 permanecen abiertos.

## Pregunta y alcance

¿Qué información de radio y enlace expone el firmware instalado a través del acceso actual? Distinguir datos visibles, datos devueltos por las páginas examinadas e inferencias. El [soporte CSI documentado por MediaTek](MT7916-CSI.md) es contexto del fabricante, no un resultado de EXP-06.

Sesión manual acotada: hasta diez minutos y tres lecturas de una misma vista de estado, separadas aproximadamente quince segundos, sin reconexiones provocadas ni tráfico de prueba. Si hace falta ampliar el alcance o una operación no es claramente de consulta, detener esa operación y revisarla juntos.

## Condiciones y límites

- Confirmar con el operador el montaje actual, sin cambiar conexiones para ajustarlo al supuesto histórico Ethernet directo sin WAN. Usar el acceso habitual; no compartir credenciales.
- Mantener quieto y conectado el cliente experimental, si ya lo está; registrar su condición inicial sin forzarla.
- Solo páginas claramente de estado. No Guardar/Aplicar, escanear, reiniciar, exportar configuración, activar diagnósticos, cambiar Debug/Syslog ni habilitar CSI.
- En la fase manual original no se reproducían solicitudes ni se ejecutaba JavaScript. La autorización posterior permite evaluar una única consulta de lectura idéntica a la ya observada, dentro del navegador autenticado y solo tras confirmar su método/ruta/parámetros. No explorar endpoints ocultos, usar Copy as cURL, copiar tokens ni enviar peticiones construidas por conjetura. GET no garantiza ausencia de efectos y POST no demuestra escritura: importa la función de la página.
- Sin PCAP, HAR, dumps ni descargas de respuestas completas. No guardar cookies, cabeceras de autorización, tokens, SSID, IP/MAC, serie ni identidad del operador/cliente. Un screenshot solo se comparte tras redacción.
- La sesión autenticada permanece en el navegador del operador. No se extraen ni persisten cookies/credenciales ni se conecta un cliente externo. La guía avanza de a un paso; la consulta puntual no habilita polling continuo.

## Secuencia guiada

1. Confirmar montaje y abrir la GUI habitual. Informar título de página y nombres de menús Estado/WLAN/Clientes/Diagnóstico, sin modificar opciones.
2. Elegir juntos una vista de estado disponible. Registrar etiquetas exactas, valores no identificantes, unidades y alcance: radio, AP, cliente o backhaul. No asumir privilegios por HTTP 200.
3. Solo si la vista no basta, abrir Herramientas de desarrollador → Red y observar las solicitudes que la navegación normal de esa misma página ya realiza. Inspeccionar método, ruta sanitizada sin secretos, tipo de contenido y nombres de campos en la respuesta; no reenviar. Si registrar la ruta expondría un identificador, reemplazarlo por un alias estable.
4. Para campos útiles, realizar tres lecturas de la misma vista con tiempos relativos. Indicar actualización automática, valor instantáneo/promedio/acumulado solo si está documentado por la interfaz. No inventar semántica ni unidad.
5. Cerrar la observación y registrar condición final, cobertura y límites. No declarar ausencia de capacidad fuera de las páginas y permisos examinados.

## Registro de observaciones

### Procedencia y montaje reportados

El operador trasladó resultados de DevTools y tres lecturas manuales. No se recibieron ni almacenaron XML completo, cookies o credenciales; el agente no repitió consultas al dispositivo. La comprobación local se limita a transcribir y reconciliar aritméticamente los valores reportados.

Ubuntu mantiene Internet por Wi-Fi y un enlace Ethernet directo al puerto LAN1 del ZTE. Ambas interfaces comparten subred; el operador informa haber comprobado la ruta con `ip route get`, sin salida original aportada. El celular experimental está asociado en 5 GHz. No inferir que el ZTE tenga WAN por existir Internet en Ubuntu ni que el navegador permita fijar una interfaz de salida.

Identificación confirmada por el operador: hardware V9.0.5, firmware V9.0.0P1_ANTEL, boot V1.0.0 y modo Agente. El reloj del ZTE parece no sincronizado; no asumir su exactitud. Se usó la cuenta GUI existente, sin inferir administración/root ni registrar su nombre.

### Superficies observadas por el operador

Solicitud legítima identificada por `_type=menuData&_tag=wlan_status_lua.lua`: HTTP 200 y respuesta XML. Confirmación posterior del operador: Brave en Ubuntu, GET a `/`, parámetros `_type`, `_tag` y `_` en query. El valor de `_` no se conserva ni se inventa; la consulta puntual reutiliza el valor de una solicitud ya observada dentro del navegador.

| Objeto | Contenido reportado | Límite |
|---|---|---|
| `OBJ_WLANAP_ID` | Configuración de ocho AP lógicos | Leer configuración no implica modificarla; no asumir ocho radios físicos |
| `OBJ_WLANCONFIGDRV_ID` | BSSID, RealRF, ChannelInUsed, paquetes y bytes | No se conserva el BSSID; significado de RealRF y alcance exacto de contadores pendientes |
| `OBJ_WLANSETTING_ID` | RD1 (2,4 GHz), RD2 (5 GHz) | Canales observados 10 y 52; asociación exacta de filas/objetos no verificada aquí |
| `OBJ_ACCESSDEV_ID` | Identificación de clientes asociados | **Otra solicitud independiente**, cuyo nombre/ruta todavía no se confirmó; no atribuirla a `wlan_status_lua.lua` |

### Tres lecturas del AP lógico AP5

| Contador | Lectura 1 | Lectura 2 | Lectura 3 | Δ 1→2 | Δ 2→3 | Δ 1→3 |
|---|---:|---:|---:|---:|---:|---:|
| RX paquetes | 2517 | 2635 | 2793 | 118 | 158 | 276 |
| TX paquetes | 1187 | 1257 | 1360 | 70 | 103 | 173 |
| RX bytes | 677174 | 685148 | 695494 | 7974 | 10346 | 18320 |
| TX bytes | 261566 | 268972 | 278626 | 7406 | 9654 | 17060 |

No se registraron intervalos exactos: **no calcular paquetes/s, bytes/s, throughput ni tasas PHY**. Los valores aumentan en estas lecturas; eso no prueba persistencia tras reinicio, ancho del contador, ausencia de wrap/reset fuera de la ventana ni tráfico exclusivo del celular. No equiparar AP5 con un cliente ni deducir automáticamente su relación con la etiqueta de SSID.

RSSI, SNR, MCS y CSI no se encontraron en las respuestas examinadas, según el operador. No demuestra ausencia en otras vistas, permisos o interfaces del firmware.

### Evidencia, hipótesis y fabricante

- **Observado y reportado por el operador:** versiones, modo, XML/objetos, canales y lecturas anteriores. No sustituye una respuesta original examinada independientemente.
- **Verificado localmente:** diferencias aritméticas de las lecturas suministradas, no el origen HTTP ni la semántica de campos.
- **Hipótesis:** los contadores podrían permitir medir actividad por AP si se confirman alcance, unidades, continuidad y tiempos; la sesión del navegador podría reutilizarse para una consulta idéntica.
- **Documentado por el fabricante:** la ruta CSI del código MediaTek sigue siendo evidencia externa separada; no se encontró una API CSI ANTEL ni se demostró compatibilidad.

Un nombre de campo sin valor útil no prueba disponibilidad de la medición. No convertir AssocRate ni deducir MCS a partir de una tasa sin documentación suficiente. RSSI del cliente sobre el AP y RSSI medido por el AP sobre el cliente son observaciones diferentes.

## Prueba mínima HTTP preparada (todavía no ejecutada)

Mapeo confirmado por el operador: `OBJ_WLANCONFIGDRV_ID` contiene instancias de pares consecutivos `ParaName`/`ParaValue`; seleccionar exactamente `_InstID=DEV.WIFI.AP5` y comprobar `WLANViewName=DEV.WIFI.RD2`. Extraer únicamente `ChannelInUsed`, `TotalPacketsReceived`, `TotalPacketsSent`, `TotalBytesReceived` y `TotalBytesSent`. Rechazar instancia duplicada, pares inesperados, identificadores no exactos o valores no enteros no negativos; el canal activo debe ser positivo. Los enteros se conservan como cadenas decimales mediante BigInt, sin pérdida de precisión.

El bloque de consola entregado por chat no lee cookies ni escribe archivos/storage, no instala herramientas y no se incorpora como colector. Sintaxis y 23 casos VM sintéticos PASS; verificación independiente corrigió dos casos de aceptación indebida (espacios en identificadores y markup anidado en IF_ERRORID), luego revalidó ambos. DOMParser fue simulado en las pruebas: **no hay todavía prueba en Brave, parser XML real ni red del dispositivo**. Si no aparece la solicitud previa adecuada en Resource Timing, se detiene sin consulta ni recarga automática.

La secuencia siguiente conserva el diseño; los pasos 1 y 2 ya fueron confirmados por el operador:

1. Confirmar desde la entrada **ya existente** de Red el método, ruta relativa sin secretos, ubicación de `_type`/`_tag`, tipo de contenido y presencia de requisitos adicionales. No comunicar valores de cookies, cabeceras de autorización ni tokens. Si hay parámetros extra, comunicar solo sus nombres.
2. Revisar el mínimo esquema sanitizado que vincula AP5 con sus cuatro contadores: etiquetas XML/atributos necesarios, sin identificadores ni valores privados. No buscar todavía la solicitud de clientes desconocida.
3. Con esos datos, preparar una sola ejecución dentro del contexto de la misma página/origen. El navegador adjunta su autenticación existente sin que el código lea cookies. Si la GUI requiere un token adicional, no extraerlo ni adivinarlo: revisar su mecanismo legítimo antes de avanzar.
4. Límite previsto: una solicitud, sin bucles, reintentos ni redirects; timeout local de cinco segundos. Verificar HTTP, XML válido y AP5 inequívoco; mostrar solo los cuatro contadores y tiempos UTC/monótonos locales de inicio/fin. No imprimir ni guardar XML completo, cabeceras, tokens ni identificadores. Un HTTP 200 con página de login no cuenta como telemetría.
5. Contrastar los valores con la vista de estado próxima en el tiempo, sin exigir igualdad mientras avanzan los contadores. Si hay error, autenticación vencida, redirección o esquema inesperado, detenerse sin reintento automático. Un timeout local no demuestra que el servidor no haya atendido la solicitud.

El candidato mínimo es una consulta same-origin de vida corta, no un colector Python/Node con cookies exportadas, un servidor intermediario o acceso remoto al perfil del navegador. No se entrega código ejecutable hasta conocer la solicitud real. Una sola lectura temporizada valida adquisición y esquema, **no** una tasa entre muestras. Cualquier repetición posterior necesita un alcance acotado explícito; el polling continuo sigue excluido.

## Criterio de cierre y decisiones

El resultado es un inventario con procedencia, unidades conocidas/desconocidas, repetibilidad y superficies examinadas. También es válido documentar que el acceso actual no muestra determinados campos; la conclusión será «no expuesto por las páginas y permisos examinados», no «el hardware no puede medirlo».

- **Observado:** únicamente lo comunicado/comprobado en esta sesión, con su fuente y límites.
- **Hipótesis:** interpretaciones separadas, con la prueba que faltaría.
- **Documentado por el fabricante:** referencias externas como MediaTek, sin trasladarlas al firmware ANTEL.

Si hay telemetría útil, diseñar después una medición controlada. Si no, proponer identificación de la pila mediante documentación/imagen oficial y eventualmente un plan UART específico. Ninguna de esas acciones se inicia automáticamente ni este experimento cierra gates.
