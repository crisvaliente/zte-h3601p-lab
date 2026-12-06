# EXP-06: observability of the existing firmware
Objective: add Python CI to PR #3, conditionally merge it, document the MediaTek CSI source, and inventory the existing GUI without changing device state.
Branch: feat/exp04-exp05-instruments for CI/merge; a new feature branch after merge for EXP-06. Delivery: existing single PR #3 for CI; later documentation local unless publication requested. Forecast: ~200 authored lines; checks: Python unittest, npm test, CI and document readback.

## Specs
S1. «Verificá el HEAD y la CI del PR #3, incorporá la suite Python a CI y, si todo pasa sin bloqueantes, ejecutá el merge.»
S2. «Documentá el hallazgo de CSI para MT7916 utilizando el código fuente oficial de MediaTek como referencia primaria.»
S3. «Prepará y avancemos con EXP-06: inventario de observabilidad del firmware actual mediante la GUI y las solicitudes legítimas que esta realiza.»
S4. «Guiame paso a paso en aquellas operaciones que requieran mi intervención física o interacción con el dispositivo.»
S5. «Conservá separados los resultados observados, las hipótesis y las capacidades documentadas por el fabricante.»
S6. «No modifiques firmware, configuración ni credenciales. No cierres artificialmente ningún gate.»
S7. «El objetivo de esta etapa es comprender qué información podemos extraer del ZTE en su estado actual y reducir la incertidumbre sobre una futura ruta de acceso a CSI.»
S8. «Avancemos sin sobreingeniería.»

## Tasks
T1 | S1,S6,S8 | bounded worker + parent verification | in_progress | add existing Python suite to CI using setup-python already present; Risk: item 5 (CI environment); commit pending.
T2 | S1 | parent | pending | push authorized PR update, wait exact HEAD CI, recheck blockers, merge only on success; commit/merge pending.
T3 | S2,S5,S7 | bounded worker | pending | primary-source CSI note with immutable MediaTek links and explicit local compatibility unknown; commit pending.
T4 | S3,S4,S5,S6,S7,S8 | bounded worker + parent | pending | minimal EXP-06 protocol/result template, no invented observations; commit pending.
T5 | S3,S4,S5,S6,S7 | parent + human | pending | guided GUI inventory, record only sanitized observations; requires human interaction, no device automation; commit pending.

## Log
L1 — Original request (verbatim):
Aprobamos la dirección propuesta.

1. Verificá el HEAD y la CI del PR #3, incorporá la suite Python a CI y, si todo pasa sin bloqueantes, ejecutá el merge.
2. Documentá el hallazgo de CSI para MT7916 utilizando el código fuente oficial de MediaTek como referencia primaria.
3. Prepará y avancemos con EXP-06: inventario de observabilidad del firmware actual mediante la GUI y las solicitudes legítimas que esta realiza.
4. Guiame paso a paso en aquellas operaciones que requieran mi intervención física o interacción con el dispositivo.
5. Conservá separados los resultados observados, las hipótesis y las capacidades documentadas por el fabricante.

No modifiques firmware, configuración ni credenciales. No cierres artificialmente ningún gate.

El objetivo de esta etapa es comprender qué información podemos extraer del ZTE en su estado actual y reducir la incertidumbre sobre una futura ruta de acceso a CSI.

Avancemos sin sobreingeniería.

L2 — Initial readback: PR #3 OPEN/MERGEABLE/CLEAN at 3ccfaf5d8d3d02b4ca703bee1f350b2b2eabb882, CI47620750256SUCCESS. Working tree clean before this tracker. Existing workflow already installs Python3.13 for UI but omits unittest suite. RDD on. CI edit needs independent verification and due native review; consent remains separate. No meaningful RED code test for a declarative CI wiring change: verify exact invocation/order and run actual suites, then hosted CI. No package/dependency/action version change planned. Prior read-only research is complete and reusable. No new capture, device access or gate PASS authorized by implementation steps.
L3 — Worker added only three workflow lines; worker Python32/32 and JS37/37 PASS. Parent spot check Python32/32(16.013s), JS37/37 and diff --check PASS. Hosted3.13 remains pending. Independent verifier launched. Preliminary assess could not assess ambient untracked tracker; normalize with explicit staging and committed-range selector. Premature inspect of old candidate stopped with acknowledged_predecessor_passive_delta; no authority created or recovery attempted. Worker admission initially rejected missing standalone Allowed edit surfaces heading; fixed only heading and admitted, no writer executed twice.
