# Limitaciones

## Sobre el hardware

- **Actualización del 05/12/2026:** una inspección física posterior identificó inscripciones **MT7976DN**, **MT7916AN** y **Spansion S34ML01G200TF100**. Esas lecturas visuales son observaciones, pero no validan la identificación del SoC, RAM, UART, la interfaz ni geometría NAND. Ver [BITACORA-2026-12-03-05.md](BITACORA-2026-12-03-05.md).
- **El perfil esperado del software es histórico y ya tiene una contradicción física en la flash.** No interpretar dumps reales empleando los supuestos Winbond sin corregir y probar el motor.
- **Antes de la inspección de diciembre, ningún dato del equipo estaba verificado.** El perfil "esperado" (SoC ZX279128S, 2 × Cortex-A9, 256 MiB de RAM, SPI-NAND Winbond W25N02KV de 256 MiB, Wi-Fi MediaTek MT7916, consola a 115200 8N1) sale de notas de sesiones anteriores atribuidas a `wmemcmp/h3601p`. Al 28/11/2026 ese repositorio aparece vacío y no se pudo volver a comprobar.
- **Hay una fuente en contra.** Un hilo del foro de OpenWrt lista ZX279128R y MT7915DA + MT7975D para un "H3601". Puede ser otro modelo, otra revisión o un error. La herramienta muestra esas alternativas como "parecido", nunca como "coincide".
- **G1 parcial:** se leyó **MT7916AN** en la placa; falta validar conexiones, firmware y funcionamiento. El plan de CSI continúa condicionado al firmware.
- **CSI en MT7916 ya tiene antecedentes** (ZTECSITool, con firmware cerrado de ZTE). Ver [ANTECEDENTES-CSI.md](ANTECEDENTES-CSI.md) para lo que existe y lo que queda abierto.
- **La geometría de flash implementada** (páginas de 2048 + 128 bytes, 64 páginas por bloque, 2048 bloques) se obtuvo de la hipótesis Winbond W25N02KV. **No es aplicable por defecto** al chip Spansion observado: debe sustituirse únicamente tras verificar datasheet, método de lectura y pruebas.
- **El log de ejemplo es sintético.** Lo escribí a mano con valores y un layout de particiones inventados. No sale de ningún equipo real.

## Sobre la caracterización dinámica

- El acceso HTTP autenticado está reportado; sus privilegios no están determinados. HTTP 200 no prueba autenticación ni acceso administrativo.
- EXP-02 y EXP-03 tienen contadores finales de procedencia externa (originales en poder de ChatGPT, según Cristian): cero descartes del kernel en ambos. No se verificaron localmente; el archivo local de EXP-03 no contiene ese contador.
- No se encontraron términos RSSI, SNR o CSI en la captura local de EXP-03. No demuestra ausencia de capacidad ni disponibilidad por otra vía.
- La periodicidad de Timer/Work no demuestra escaneo RF. `AssocRate=433000` conserva unidad pendiente.
- Los registros históricos todavía carecen de metadatos para reproducción completa. Debug y configuración Syslog son intervenciones no invasivas y pueden persistir configuración; no se asume ausencia de efectos.
- Ver [experimentos](experiments/README.md), [hipótesis](HIPOTESIS.md) y [política de evidencia](evidence/README.md). No se modifican ni cierran gates.

## Sobre el análisis del log

- Se buscan patrones de U-Boot y del kernel Linux. Un bootloader propietario de ZTE puede imprimir otras cosas; lo que no se reconoce queda como "no encontrado".
- Formatos de tabla de particiones soportados: líneas del kernel (`0x…-0x… : "nombre"`), `mtdparts=` de la línea de comandos y `/proc/mtd`. Este último no trae offsets, así que no sirve para hashes por partición.
- La partición de calibración se reconoce por el nombre (`wifi`, `factory`, `art`, `caldata`, `eeprom`…). Si se llama distinto, hay que escribirla a mano.
- La memoria que reporta el kernel ("Memory: …K available") es algo menor que la física; se acepta un margen de ±32 MiB.
- El ocultado de identificadores es de buena fe: puede dejar pasar algún dato o tapar algo inocente. Revisá la copia antes de publicarla.

## Sobre la verificación de dumps

- El SHA-256 es una implementación propia, porque SubtleCrypto no calcula por partes. Está validado con los vectores del NIST (incluido el del millón de "a") y comparado contra `node:crypto` con cortes aleatorios.
- "Posible bitflip" es una heurística: 4 bits o menos distintos en un bloque. No reemplaza una tercera lectura para ver qué valor se repite.
- Con dumps que incluyen OOB, los bytes del área spare se comparan aparte y no entran en particiones ni bloques. La herramienta no sabe qué parte del OOB es ECC y qué parte son marcas de bloque malo, y no corrige ECC.
- Si los dumps tienen distinto tamaño, se compara solo el tramo común, aunque el hash completo de cada archivo sí incluye todo.
- La geometría automática se elige por el tamaño del archivo. Un dump de tamaño raro queda como "desconocido" y se trata como datos solos, salvo que se elija la geometría a mano.
- Rendimiento medido en Node: unos 2,7 s para comparar dos dumps de 64 MiB con dos particiones. En el navegador depende del equipo; dos dumps de 256 MiB deberían tardar del orden de 10 a 20 s.

## Sobre la aplicación

- El registro de gates se guarda en el `localStorage` del navegador cuando está disponible. Puede perderse si se borran los datos del sitio: exportalo.
- Las pruebas de interfaz corren en Chromium sin cabeza, en escritorio y con un teléfono emulado. No se probó en Safari, Firefox ni en teléfonos reales.
- En pantallas chicas, las tablas anchas se desplazan de costado dentro de su recuadro.

## Fuera del alcance de la v0

- G4 en adelante: OpenWrt por initramfs, escritura en la NAND y CSI.
- Conexión directa a la UART (Web Serial) o a un programador de flash.
- Interpretar el contenido de las particiones (UBI, squashfs, U-Boot env).
