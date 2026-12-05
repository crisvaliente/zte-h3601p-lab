# Formatos que entiende la herramienta

## Log de arranque

Texto crudo de la UART, tal cual sale de la terminal (minicom, picocom, PuTTY, screen). Se limpian solos los finales de línea Windows, las secuencias de color ANSI y los caracteres de control. Si más del 5 % del texto es ilegible, la herramienta avisa que probablemente la velocidad o el cableado están mal.

Campos que busca, en orden de preferencia:

| Campo | Patrones |
|---|---|
| Bootloader | `U-Boot <versión>`; líneas con "Bootloader/BootROM/CFE … version" |
| Kernel | `Linux version <x.y.z>` |
| SoC | `ZX` + 6 dígitos (+ letra); `Machine model: …` |
| CPU | `CPU: ARMv7 …`; `Cortex-A…` |
| RAM | `DRAM: <n> MiB`; `Memory: …K/<n>K available` |
| Flash | `W25N…`; líneas de spi-nand/nand con id o tamaño |
| Wi-Fi | `MT79xx` (el sufijo `e` del driver PCIe se ignora); líneas de `mt76` |
| Consola | `console=…`, `serial0:…`, `ttySn,<baudios>` |

## Tabla de particiones

Se aceptan tres formatos. Si hay varios en el mismo log, gana el del kernel.

**Kernel** (lo más común en el log):
```
Creating 7 MTD partitions on "spi0.0":
0x000000000000-0x000000100000 : "uboot"
0x000000100000-0x000000140000 : "wifi"
```

**Línea de comandos** (`mtdparts=`), con `@offset`, `ro` y `-` para "el resto":
```
mtdparts=spi-nand0:1M(uboot),256k(env)ro,1M@0x200000(wifi),-(rest)
```

**`/proc/mtd`** (sin offsets: no sirve para hashes por partición):
```
mtd0: 00100000 00020000 "uboot"
```

Las particiones que cubren toda la flash (`ALL`, `whole flash`) no cuentan como solape.

## Dumps

**Formato implementado, no geometría validada del equipo:** los tamaños y OOB siguientes derivan del perfil histórico Winbond, contradicho por la inscripción Spansion. No interpretarlos como especificaciones de la NAND observada. Ver [LIMITACIONES](LIMITACIONES.md).

Archivos binarios de la flash completa o de una parte. Se reconocen por el tamaño:

| Tamaño | Lectura |
|---|---|
| 268 435 456 bytes (256 MiB) | Solo datos |
| 285 212 672 bytes | Datos + OOB de 128 por página de 2048 |
| 276 824 064 bytes | Datos + OOB de 64 por página de 2048 |
| Otra potencia de 2 | Solo datos, posible dump parcial |
| Cualquier otro | Desconocido: puede estar cortado |

Los offsets de la tabla de particiones son siempre offsets de **datos**. Con OOB, la herramienta los traduce salteando el área spare de cada página.

## Capturas dinámicas

HTTP y Syslog se registran en [experimentos](experiments/README.md), con su [procedencia](evidence/README.md). No son logs UART y no constituyen entradas validadas para cerrar gates mediante el analizador de arranque. No se añadió soporte de formatos ni se modificó el motor.

## Reporte

"Copiar reporte (JSON)" en la pestaña Dumps entrega nombres de archivo, opciones, hashes completos y por partición, bloques distintos y alertas. Conviene guardarlo junto a los dumps.
