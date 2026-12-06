# Evidencia privada y derivados revisados

**No guardar originales sensibles en Git.** Este directorio contiene la política y referencias documentales, no las capturas crudas. Un repositorio privado tampoco reemplaza la minimización de datos.

## Inventario de procedencia

| ID | Artefacto | Disponibilidad y alcance de revisión |
|---|---|---|
| E-HTTP-LOCAL | `~/zte-respuesta-http.txt` | Revisado localmente mediante agregados: HTTP 200 y contenido de login/sesión. No prueba autenticación ni privilegios |
| E-03-LOCAL | `~/zte-syslog-exp03.txt` | Revisado localmente: 91 registros UDP 514, términos y periodicidad. Sin contadores finales del kernel |
| E-02-EXTERNA | Original EXP-02 en poder de ChatGPT, según Cristian | No disponible en la ruta local indicada; 221 paquetes totales y cero descartes reportados externamente |
| E-03-EXTERNA | Original EXP-03 con contadores en poder de ChatGPT, según Cristian | Cero descartes reportados externamente; identidad byte a byte y correspondencia de ventana con E-03-LOCAL sin verificar |
| E-FISICA | Fotografías/lecturas de la inspección | Referenciadas por la bitácora; no revalidadas en esta reorganización |

## Custodia y trazabilidad

El responsable conserva los originales fuera del contenido versionado, con acceso restringido. Para los instrumentos EXP-04/05, `capturas/` es una cuarentena local ignorada por Git, con directorios 0700 y archivos 0600; no equivale a backup externo ni a cifrado. La custodia duradera requiere una copia externa autorizada. No crear aquí enlaces simbólicos hacia originales. Ver [instrumentos](../experiments/INSTRUMENTOS.md). Para cada adquisición futura registrar privadamente: ID, responsable/custodio, fecha y zona horaria, herramienta/versión, comando o procedimiento, bytes y SHA-256, configuración y restricciones de acceso.

Los hashes **no fueron calculados en esta reorganización**. Registrar un hash permite comprobar integridad, no demostrar la veracidad o completitud de una captura. No asignar el mismo hash a versiones externas/locales sin compararlas.

## Antes de incorporar un derivado

1. Crear una copia fuera de Git; conservar intacto el original.
2. Eliminar credenciales, cookies, tokens, datos de sesión, MAC/BSSID, seriales, SSID/nombres de dispositivos e identificadores indirectos; revisar también metadatos y nombres de archivo.
3. Usar alias coherentes cuando haga falta correlación; proteger la tabla de correspondencias.
4. Registrar fuente, transformaciones y campos eliminados, sin copiar los valores sensibles.
5. Revisar manualmente el resultado completo antes de agregarlo a Git. El ocultado del motor no garantiza anonimización de HTML o Syslog.

Las direcciones privadas de la topología experimental se documentan porque son necesarias para reproducirla; no habilitan publicar el resto de la captura. Nunca incluir dumps, calibración, certificados ni bootlogs sin revisión.
