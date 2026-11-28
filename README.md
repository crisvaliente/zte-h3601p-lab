# ZTE Lab · ZXHN H3601P

Instrumento de JUMP LAB para los primeros gates del desarme de un ZTE ZXHN H3601P ("Wifi Max" de Antel): documentar el equipo, analizar el log de arranque por UART y verificar los backups de la NAND.

**Solo observa y verifica.** No escribe en la flash, no flashea y no da instrucciones para hacerlo. Todo corre en el navegador: los logs y los dumps no salen de tu computadora.

> El perfil del hardware que usa la herramienta **no está verificado**. La fuente original (el repo comunitario `wmemcmp/h3601p`) aparece vacía, y otra fuente describe un "H3601" con otro SoC y otro chip Wi-Fi. Ver [docs/LIMITACIONES.md](docs/LIMITACIONES.md).

## Qué hace

- **Gates G0–G3**: pasos, criterios de PASS y evidencia por gate. El PASS lo marca la persona; la app nunca lo infiere. Registro exportable en JSON.
- **Log de arranque**: extrae bootloader, kernel, SoC, CPU, RAM, flash, Wi-Fi, consola, tabla de particiones MTD, bloques malos y errores. Cada dato muestra la línea de la que salió. Compara con el perfil esperado (coincide / parecido / difiere / no encontrado). Genera una copia sin MAC, números de serie, claves ni IP públicas.
- **Dumps de la NAND**: SHA-256 de uno o dos dumps de hasta cientos de MB, por bloques y en un Web Worker. Detecta si el dump trae área OOB/spare. Si los dumps difieren, lista los bloques y separa los posibles bitflips de las diferencias reales. Calcula hashes por partición y da alerta grave si la partición de calibración Wi-Fi está vacía o difiere entre lecturas.
- **Límites**: qué es real, qué es supuesto y qué no hace.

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
| `docs/` | [LIMITACIONES](docs/LIMITACIONES.md), [FORMATOS](docs/FORMATOS.md), [ADR 0001](docs/adr/0001-alcance-v0.md), [ANTECEDENTES-CSI](docs/ANTECEDENTES-CSI.md) |

## Licencia

MIT. Ver [LICENSE](LICENSE).
