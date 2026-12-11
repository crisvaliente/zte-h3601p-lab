# EXP-06: inventario de observabilidad del firmware actual

**Estado al 11 de diciembre de 2026: serie finita real PASS reportada por el operador en Brave.** Siete muestras de AP5/RD2/canal 52 y seis intervalos permiten calcular incrementos de contadores por segundo del host. Un intento anterior quedó parcial por cambio de visibilidad y se conserva separado. Sin cambios de firmware, configuración ni credenciales; sin colector permanente. G0–G3 permanecen abiertos. Ver [checkpoint vigente](../../odd/checkpoints/exp06-2026-12-11.md).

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
- **Hipótesis:** los contadores podrían permitir medir actividad por AP si se confirman alcance, unidades, continuidad y tiempos. La reutilización puntual y una serie finita ya tienen PASS reportado; esto no establece repetibilidad general ni semántica detallada de los contadores.
- **Documentado por el fabricante:** la ruta CSI del código MediaTek sigue siendo evidencia externa separada; no se encontró una API CSI ANTEL ni se demostró compatibilidad.

Un nombre de campo sin valor útil no prueba disponibilidad de la medición. No convertir AssocRate ni deducir MCS a partir de una tasa sin documentación suficiente. RSSI del cliente sobre el AP y RSSI medido por el AP sobre el cliente son observaciones diferentes.

## Prueba mínima HTTP ejecutada

Mapeo confirmado por el operador: `OBJ_WLANCONFIGDRV_ID` contiene instancias de pares consecutivos `ParaName`/`ParaValue`; seleccionar exactamente `_InstID=DEV.WIFI.AP5` y comprobar `WLANViewName=DEV.WIFI.RD2`. Extraer únicamente `ChannelInUsed`, `TotalPacketsReceived`, `TotalPacketsSent`, `TotalBytesReceived` y `TotalBytesSent`. Rechazar instancia duplicada, pares inesperados, identificadores no exactos o valores no enteros no negativos; el canal activo debe ser positivo. Los enteros se conservan como cadenas decimales mediante BigInt, sin pérdida de precisión.

El bloque de consola entregado por chat no lee cookies ni escribe archivos/storage, no instala herramientas y no se incorpora como colector. Sintaxis y 23 casos VM sintéticos PASS; verificación independiente corrigió dos casos de aceptación indebida (espacios en identificadores y markup anidado en IF_ERRORID), luego revalidó ambos. DOMParser fue simulado en las pruebas previas. Posteriormente el operador ejecutó el bloque en Brave con respuesta real y reportó PASS, según la muestra siguiente; el agente no recibió XML crudo ni una traza de red independiente. La regla de detención ante ausencia de solicitud previa en Resource Timing permanece: sin consulta ni recarga automática.

La secuencia siguiente conserva el diseño de la consulta ya ejecutada. No autoriza repetirla:

1. Confirmar desde la entrada **ya existente** de Red el método, ruta relativa sin secretos, ubicación de `_type`/`_tag`, tipo de contenido y presencia de requisitos adicionales. No comunicar valores de cookies, cabeceras de autorización ni tokens. Si hay parámetros extra, comunicar solo sus nombres.
2. Revisar el mínimo esquema sanitizado que vincula AP5 con sus cuatro contadores: etiquetas XML/atributos necesarios, sin identificadores ni valores privados. No buscar todavía la solicitud de clientes desconocida.
3. Con esos datos, preparar una sola ejecución dentro del contexto de la misma página/origen. El navegador adjunta su autenticación existente sin que el código lea cookies. Si la GUI requiere un token adicional, no extraerlo ni adivinarlo: revisar su mecanismo legítimo antes de avanzar.
4. Límite previsto: una solicitud, sin bucles, reintentos ni redirects; timeout local de cinco segundos. Verificar HTTP, XML válido y AP5 inequívoco; mostrar solo los cuatro contadores y tiempos UTC/monótonos locales de inicio/fin. No imprimir ni guardar XML completo, cabeceras, tokens ni identificadores. Un HTTP 200 con página de login no cuenta como telemetría.
5. Contrastar los valores con la vista de estado próxima en el tiempo, sin exigir igualdad mientras avanzan los contadores. Si hay error, autenticación vencida, redirección o esquema inesperado, detenerse sin reintento automático. Un timeout local no demuestra que el servidor no haya atendido la solicitud.

Se usó una consulta same-origin de vida corta, no un colector Python/Node con cookies exportadas, un servidor intermediario o acceso remoto al perfil del navegador. Una sola lectura temporizada valida adquisición y esquema en esta ejecución reportada, **no** una tasa entre muestras. Cualquier repetición posterior necesita un alcance acotado explícito; el polling continuo sigue excluido.

## Evidencia real: adquisición puntual cerrada

Procedencia: ejecución manual del bloque en Brave y resumen PASS trasladado por el operador. No se repitió la consulta desde el agente ni se recibieron cookies, cabeceras, XML completo o PCAP. El PASS reporta que el bloque aceptó el estado HTTP y su validación de XML/instancia/campos; no es una auditoría independiente del tráfico ni de efectos del firmware.

| Campo | Valor reportado |
|---|---|
| UTC inicio, reloj del host | `2026-12-06T18:52:14.251Z` |
| UTC fin, reloj del host | `2026-12-06T18:52:14.367Z` |
| Inicio monotónico de la página | 74906.2 ms |
| Fin monotónico de la página | 75022 ms |
| Duración de consulta y lectura del cuerpo | 115.8 ms |
| HTTP | 200 |
| Instancia / radio / canal | `DEV.WIFI.AP5` / `DEV.WIFI.RD2` / 52 |
| TotalPacketsReceived | 4208 |
| TotalPacketsSent | 2063 |
| TotalBytesReceived | 953744 |
| TotalBytesSent | 349436 |

Comprobación aritmética local: `75022 − 74906.2 = 115.8 ms`. La diferencia entre UTC inicio/fin es 116 ms; los relojes/salidas tienen resoluciones distintas y difieren aquí en 0.2 ms. Esto no certifica sincronización UTC ni el reloj del ZTE. Los valores monotónicos son relativos al contexto de esa página, no comparables automáticamente tras una navegación.

Los 115.8 ms corresponden a la transacción HTTP/lectura del cuerpo observada desde Ubuntu; **no son latencia Wi-Fi, RTT de radio, tiempo exacto de actualización de contadores ni un denominador para calcular throughput**. Las lecturas manuales anteriores carecen de tiempos y no se emparejan con esta muestra para calcular tasas. Tampoco se demostró atomicidad/frescura de los contadores del firmware ni tráfico exclusivo del celular.

**Cierre histórico del 6 de diciembre:** adquisición puntual y extracción selectiva completadas con PASS real reportado; entonces quedaban pendientes semántica detallada, repetibilidad y serie temporal. Se conserva sin combinar esta muestra con la serie posterior. Checkpoint histórico: [EXP-06, cierre puntual](../../odd/checkpoints/exp06-2026-12-06.md).

## Línea base finita: diseño histórico y ejecución del 11 de diciembre

Pregunta: ¿podemos obtener una secuencia coherente de contadores AP5 y tiempos del host, suficiente para estimar sus incrementos por intervalo sin introducir cambios de enlace?

- **Diseño para revisión:** siete muestras nominales en 0, 10, 20, 30, 40, 50 y 60 segundos. Máximo siete solicitudes, siempre secuenciales, sin solapamiento, sin reintentos. El operador aprobó el alcance y recibió el bloque de consola; el 6 de diciembre pausó sin ejecutarlo. La ejecución real posterior se documenta abajo.
- **Control:** misma pestaña/contexto, sesión y montaje; celular conectado y quieto en 5 GHz, sin tráfico provocado, escaneo, reconexiones ni cambios de configuración. Registrar clientes/tráfico conocidos y solicitudes automáticas de la GUI si se observan; no afirmar que el entorno está aislado ni desactivar funciones para conseguirlo.
- **Registro mínimo:** índice, inicio/fin UTC y monotónicos, duración, HTTP, AP5/RD2/canal y los cuatro contadores. Solo salida sanitizada; nada de cookies, tokens, XML crudo, archivos o storage. Conservar tiempos reales, no sustituirlos por el calendario nominal.
- **Análisis posterior:** seis intervalos; usar diferencias de contadores y tiempo monotónico real entre puntos representativos de consultas (por ejemplo, sus puntos medios). Conservar también las ventanas inicio/fin: el punto medio es una convención del host, no el instante de medición del firmware. Las magnitudes serán incrementos de contadores por segundo, no tasas PHY, capacidad del enlace ni throughput de aplicación demostrado.
- **Detención:** ante timeout local de cinco segundos, error HTTP/XML, sesión vencida, cambio de contexto/instancia/radio/canal o contador decreciente. No reparar, reautenticar, inferir wrap/reset, reiniciar ni repetir automáticamente. Un incremento cero es una observación, no un fallo ni prueba de ausencia de tráfico.
- **Aceptación:** siete muestras válidas en el mismo contexto/canal, tiempos crecientes e intervalos reales positivos, contadores no decrecientes y seis diferencias reconciliadas; documentar faltantes/jitter y actividad concurrente. Una secuencia incompleta se informa como parcial, no se rellena. El resultado demostraría viabilidad de esa línea base, no causalidad, RF ni CSI.

Preparación validada antes del cierre: sintaxis y **20/20 pruebas sintéticas PASS**, también ejecutadas por un verificador independiente sin bloqueantes materiales. Se reutilizó la validación XML puntual; la serie agrega programación absoluta, intervalos monotónicos reales, diferencias/tasas y detención ante inconsistencias, pestaña oculta o atraso superior a un segundo. VM/temporizadores/DOMParser simulados: **no equivale a una serie real ni a prueba de radio**. No se modificó el bloque durante este cierre.

Copia íntegra del bloque ya revisado: Engram #3466 (`exp06/browser-series-reviewed-code`), SHA-256 `1f99a11a62a45c068fb652acf7f9dd2c40646f26860e66ca103b4e188f4a1d37`; también disponible en el chat. No depender de archivos temporales ni añadir una herramienta permanente.

### Resultado real consolidado del 11 de diciembre

El operador ejecutó el bloque revisado sin cambios (#3466). El primer intento dio **STOP por cambio de visibilidad**, confirmado por el humano al cambiar de pestaña/ventana: cuatro intentos, cuatro muestras aceptadas y tres intervalos, entre `2026-12-11T15:50:01.605Z` y `2026-12-11T15:50:31.722Z`. Reconciliación local: 12 diferencias y 12 tasas, span entre puntos medios de 29.99925 s; incrementos RX/TX de 82/53 paquetes y 4990/4597 bytes. Es evidencia **parcial**, no se completa ni se mezcla con la serie PASS.

Tras autorización humana separada para **una nueva ejecución manual** con pestaña visible, el segundo intento dio **PASS: siete intentos, siete muestras y seis intervalos**, todos HTTP 200, AP5/RD2/canal 52. Ventana UTC: `2026-12-11T15:52:58.938Z` → `2026-12-11T15:53:59.055Z`. Span entre puntos medios: 60.00010000000149 s.

| Contador | Incremento total | Tasa media ponderada por tiempo (por segundo) |
|---|---:|---:|
| RX paquetes | 151 | 2.5166624722291506 |
| TX paquetes | 93 | 1.5499974166709338 |
| RX bytes | 8840 | 147.33308777818337 |
| TX bytes | 7998 | 133.2997778337003 |

El [checkpoint vigente del 11 de diciembre](../../odd/checkpoints/exp06-2026-12-11.md) conserva las siete ventanas UTC/monotónicas, contadores y seis diferencias para reconstrucción. Fuente: JSON real trasladado por el operador desde Brave, no XML crudo ni captura de red independiente. Reconciliación local independiente: siete duraciones/puntos medios/programación sin solapamiento, seis intervalos, 24 diferencias y 24 tasas reportadas; no valida el origen HTTP ni la semántica del firmware. Resultados referenciados en Engram #3483; bloque aprobado #3466 intacto.

Estas tasas describen incrementos de contadores por tiempo del host: **no son throughput de aplicación, tasa PHY, RF ni CSI**, ni tráfico exclusivo del celular. El punto medio no establece atomicidad/frescura del firmware. La diferencia respecto de contadores del 6 de diciembre no identifica una causa de reset. Se reportó recuperación del problema DHCP del celular con una concesión observada; no se conservan identificadores ni screenshots.

La consolidación queda cerrada sin consultas nuevas ni repetición automática. Próximo paso únicamente: definir una pregunta futura y obtener autorización explícita antes de actuar; no se propone aquí un nuevo experimento.

## Criterio de cierre y decisiones

El resultado es un inventario con procedencia, unidades conocidas/desconocidas, repetibilidad y superficies examinadas. También es válido documentar que el acceso actual no muestra determinados campos; la conclusión será «no expuesto por las páginas y permisos examinados», no «el hardware no puede medirlo».

- **Observado:** únicamente lo comunicado/comprobado en esta sesión, con su fuente y límites.
- **Hipótesis:** interpretaciones separadas, con la prueba que faltaría.
- **Documentado por el fabricante:** referencias externas como MediaTek, sin trasladarlas al firmware ANTEL.

Si hay telemetría útil, diseñar después una medición controlada. Si no, proponer identificación de la pila mediante documentación/imagen oficial y eventualmente un plan UART específico. Ninguna de esas acciones se inicia automáticamente ni este experimento cierra gates.
