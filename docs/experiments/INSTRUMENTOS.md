# Instrumentos EXP-04 y EXP-05

Herramientas Linux/Python 3 estándar, independientes de la aplicación y de sus gates. La adquisición escucha tráfico: no autentica, no configura el ZTE, no cambia rutas y no escribe firmware. Activar Debug/Syslog o actuar sobre un cliente es otra intervención, que debe registrarse explícitamente.

## Requisitos y limitaciones de esta versión

Usar **Python 3.11 o posterior** para el colector (usa `hashlib.file_digest`); este entorno se comprobó con Python 3.14. La versión mínima todavía no se rechaza explícitamente antes de capturar: no usar Python 3.10. La cancelación con Ctrl-C tampoco finaliza todos los metadatos de una captura parcial; en estas pruebas dejar terminar el timeout. Son limitaciones informativas pendientes, no validaciones realizadas sobre otros intérpretes o cancelaciones reales.

## Preflight de red

```bash
python3 tools/zte_capture.py preflight \
  --interface enx00e04c360f6f --source 192.168.1.2 --host 192.168.1.1
```

Comprueba interfaz activa/carrier, dirección local y ruta ligada al dispositivo. No envía ping ni HTTP. Que Wi-Fi comparta subred no invalida la prueba si se fija Ethernet; una ruta normal puede cambiar, por eso cada adquisición repite el preflight.

## EXP-04: línea base acotada

Antes de capturar, registrar configuración de Debug/Syslog, fecha/zona horaria y ausencia de estímulos deliberados. No cambiar opciones para «conseguir tráfico» sin documentar la intervención.

```bash
python3 tools/zte_capture.py capture \
  --interface enx00e04c360f6f --source 192.168.1.2 --host 192.168.1.1 \
  --port 514 --duration 300 --max-packets 2000 \
  --output capturas/exp04-baseline
```

El instrumento usa `tcpdump` con filtro UDP exacto y sin modo promiscuo, snaplen 65535 y límites de duración/paquetes. Sólo captura paquetes del emisor/destinatario indicados en esa interfaz; no es un barrido de red. Las opciones inválidas o un preflight fallido no crean una sesión.

### Privilegios

Por defecto no eleva privilegios. En este Ubuntu el usuario no puede abrir UDP 514 y tcpdump no tiene capabilities; una adquisición real puede requerir autorización administrativa.

Con aprobación explícita para esa ejecución se puede agregar `--sudo`. Sólo se ejecutan `/usr/bin/timeout` y `/usr/bin/tcpdump` mediante `sudo -n`; Python y la escritura de evidencia permanecen sin privilegios. No se piden ni almacenan contraseñas; si sudo no está autorizado, la ejecución falla y lo deja registrado. **Nunca ejecutar el instrumento completo con sudo**, cambiar capabilities o modificar límites de puertos como atajo.

El proceso privilegiado también queda limitado por timeout. No cambiar el filtro ni usar otros destinos al reutilizar una autorización. El agente debe pedir aprobación específica antes de invocar `--sudo`.

## Artefactos privados

Cada ejecución requiere un directorio nuevo bajo `capturas/`, ignorado por Git: cuarentena local con directorio 0700 y archivos 0600. No usar symlinks ni reutilizar sesiones existentes. No es un backup externo ni una garantía de cifrado o protección frente a administradores.

La sesión contiene PCAP, stderr privado de tcpdump y manifiesto `zte-lab-capture/v1` con parámetros, herramientas, tiempos UTC/monótono, bytes/hash, estado y contadores disponibles. Los valores no disponibles quedan como null; no se inventan ceros. No publicar estos archivos: pueden contener identificadores, sesiones y secretos. Un hash acredita integridad de los bytes, no completitud de la observación.

Una sesión fallida se conserva como fallida, no se presenta como captura completa. Cero paquetes puede significar silencio, Syslog deshabilitado, destino distinto u otra condición; no demuestra falta de capacidad. Cero descartes del kernel no garantiza entrega UDP de extremo a extremo.

## EXP-05: correlación con cliente

Ver [análisis offline, marcadores y secuencia](ANALISIS.md). El analizador no requiere privilegios.

Usar una sesión distinta y registrar marcas temporales: línea base, desconexión voluntaria, reconexión y recuperación. Pedir intervención humana sobre el cliente experimental cuando el colector esté preparado. No desconectar el Wi-Fi habitual de Ubuntu ni provocar desautenticaciones forzadas.

La correlación temporal no demuestra causalidad por sí sola. Conservar ventanas antes/después, identificar efectos esperados y repetir sólo bajo autorización. No atribuir escaneo RF a Timer/Work ni convertir AssocRate sin unidad verificada.

## Verificación sin dispositivo

```bash
python3 -m unittest discover -s tests/python -v
npm test
```

Las pruebas Python usan backend y tráfico sintéticos aislados: no ejecutan sudo real ni requieren el ZTE. La validación física se registra por separado; pasar tests no equivale a ejecutar EXP-04/05 ni a cerrar G0–G3.
