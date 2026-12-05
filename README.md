# ZTE Lab · ZXHN H3601P

Instrumento de JUMP LAB para los primeros gates del desarme de un ZTE ZXHN H3601P ("Wifi Max" de Antel): documentar el equipo, analizar el log de arranque por UART y verificar los backups de la NAND.

**Solo observa y verifica.** No escribe en la flash, no flashea y no da instrucciones para hacerlo. Todo corre en el navegador: los logs y los dumps no salen de tu computadora.

> **La flash observada contradice el perfil implementado:** se documentó una Spansion S34ML01G200TF100, no la Winbond del motor. No aplicar su geometría a dumps reales. SoC, RAM, UART y geometría siguen pendientes. Ver [LIMITACIONES](docs/LIMITACIONES.md).

## Investigar con trazabilidad

Empezar por el [estado actual](docs/ESTADO-ACTUAL.md), seguir la [bitácora histórica](docs/BITACORA-2026-12-03-05.md) y consultar los [experimentos EXP-01–03](docs/experiments/README.md). El registro de [hipótesis](docs/HIPOTESIS.md) separa interpretaciones de hechos; la [política de evidencia](docs/evidence/README.md) mantiene privados los originales.

La caracterización dinámica no invasiva complementa UART/NAND: HTTP y Syslog no sustituyen G0–G3 ni demuestran CSI. Activar Debug o configurar Syslog es una intervención, no observación puramente pasiva. La reorganización documental no cambia el motor, no declara PASS y no autoriza nuevos ensayos. Ver [ADR 0002](docs/adr/0002-caracterizacion-dinamica.md).

## Qué hace

- **Gates G0–G3**: pasos, criterios de PASS y evidencia por gate. El PASS lo marca la persona; la app nunca lo infiere. Registro exportable en JSON.
- **Log de arranque**: extrae bootloader, kernel, SoC, CPU, RAM, flash, Wi-Fi, consola, tabla de particiones MTD, bloques malos y errores. Cada dato muestra la línea de la que salió. Compara con el perfil esperado (coincide / parecido / difiere / no encontrado). Genera una copia sin MAC, números de serie, claves ni IP públicas.
- **Dumps de la NAND**: SHA-256 de uno o dos dumps de hasta cientos de MB, por bloques y en un Web Worker. Detecta si el dump trae área OOB/spare. Si los dumps difieren, lista los bloques y separa los posibles bitflips de las diferencias reales. Calcula hashes por partición y da alerta grave si la partición de calibración Wi-Fi está vacía o difiere entre lecturas.
- **Límites**: qué es real, qué es supuesto y qué no hace.

## Instrumentos de adquisición

Los instrumentos Python para EXP-04/05 son independientes del motor del navegador. Ver [preflight, captura privada y límites de privilegios](docs/experiments/INSTRUMENTOS.md). No modifican firmware ni cierran gates. Pruebas locales: `python3 -m unittest discover -s tests/python -v`.

## Usar

Abrir `index.html` con doble clic. Es un único archivo con todo incluido y funciona sin red.

También se puede publicar con GitHub Pages: *Settings → Pages → Deploy from a branch*, rama `main`, carpeta `/ (root)`.

## Desarrollar

```bash
npm ci                 # solo instala esbuild
npm test               # pruebas del motor con node:test (Node ≥ 20)
npm run build          # regenera index.html desde src/
python3 tests/ui/ui.py "file://$PWD/index.html"   # pruebas de interfaz (Playwright + Chromium)
```

`index.html` es generado: después de cambiar `src/`, correr `npm run build` y commitearlo. El CI falla si no está al día.

## Estructura

| Ruta | Contenido |
|---|---|
| `src/engine/` | Lógica sin DOM: `sha256.js`, `bootlog.js`, `mtd.js`, `dump.js`, `redact.js`, `gates.js`, `v9.js` (perfil esperado con fuentes) |
| `src/worker/` | Worker que compara los dumps fuera del hilo principal |
| `src/ui/` | Interfaz en JavaScript sin frameworks |
| `data/` | Log sintético de ejemplo, rotulado como tal |
| `tests/engine/` | Pruebas del motor |
| `tests/ui/` | Pruebas de interfaz con navegador |
| `docs/` | [Estado actual](docs/ESTADO-ACTUAL.md), [bitácora](docs/BITACORA-2026-12-03-05.md), [limitaciones](docs/LIMITACIONES.md), [formatos](docs/FORMATOS.md), [hipótesis](docs/HIPOTESIS.md), [antecedentes CSI](docs/ANTECEDENTES-CSI.md) |
| `docs/experiments/` | Índice, plantilla y reconstrucción de EXP-01–03 |
| `docs/evidence/` | Política e inventario de procedencia; sin capturas crudas |
| `docs/adr/` | Decisiones históricas y trayectoria dinámica complementaria |

## Licencia

MIT. Ver [LICENSE](LICENSE).
