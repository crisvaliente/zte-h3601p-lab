# ADR 0001 · Alcance y decisiones de la v0

- Fecha: 2026-11-28
- Estado: aceptada

## Contexto

Voy a desarmar un ZTE ZXHN H3601P para aprender y, más adelante, intentar extraer CSI de su chip Wi-Fi. El plan va por gates (G0 a G6) y la regla de JUMP LAB es que un gate pasa solo si se demuestra en hardware real. Todavía no tengo el equipo en la mano. Lo que más riesgo tiene en los primeros pasos es perder la calibración de radio con un backup mal hecho.

Mientras preparaba la herramienta encontré que la fuente de los datos del hardware (`wmemcmp/h3601p`) está vacía y que otra fuente habla de otro SoC y otro chip Wi-Fi.

## Decisiones

1. **Alcance: solo G0–G3, solo observar.** La herramienta no escribe en la flash ni explica cómo hacerlo. Lo que puede romper el equipo queda fuera hasta que G3 tenga PASS.
2. **El PASS lo marca la persona.** La app muestra criterios y advierte si faltan, pero no infiere ningún PASS. Una herramienta que dice "pasó" sin evidencia contradice la regla del laboratorio.
3. **Perfil esperado con fuente y estado.** Cada dato del hardware lleva su fuente y queda "a confirmar". Las alternativas conocidas se muestran como "parecido", para que un ZX279128R o un MT7915 no se lean como coincidencia.
4. **SHA-256 propio, incremental.** SubtleCrypto necesita el buffer entero; con dumps de 256 MiB o más eso es frágil en navegadores y teléfonos. La implementación propia se valida con los vectores del NIST y contra `node:crypto`.
5. **Comparación por bloques con heurística de bitflip.** Un "no coinciden" sin más no ayuda a decidir si repetir la lectura. Listar los bloques y separar 1–4 bits de diferencias grandes sí.
6. **La calibración Wi-Fi tiene alertas graves propias.** Si está vacía, toda en 0x00 o difiere entre lecturas, se avisa aparte del veredicto general.
7. **Página única, sin dependencias en tiempo de ejecución.** JavaScript sin frameworks y esbuild solo para empaquetar. El worker va embebido como Blob para que funcione también con doble clic y sin red. Sigue el estilo de `fieldlab-rf` y `esp32-devkitc-lab`.
8. **Datos de ejemplo sintéticos y rotulados.** El log de ejemplo dice en sus primeras líneas que es inventado, y la app lo repite al analizarlo.

## Consecuencias

- G1 pasa a ser decisivo: confirma o descarta el perfil y, con el chip Wi-Fi, la viabilidad del plan de CSI con MT7916.
- La validación real de la herramienta llega con el primer log y los primeros dumps del equipo. Hasta entonces, lo probado es la lógica con datos sintéticos.
- Cuando G3 tenga PASS, una v1 podría sumar G4 (OpenWrt en RAM) en un ADR nuevo.
