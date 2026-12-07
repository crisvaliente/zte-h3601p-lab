# EXP-06: observability of the existing firmware
Objective: add Python CI to PR #3, conditionally merge it, document the MediaTek CSI source, and inventory the existing GUI without changing device state.
Branch: feat/exp06-observability from merged main ce14a62 (CI unit on feat/exp04-exp05-instruments). Delivery: PR #3 already merged for CI; EXP-06 branch publication now explicitly authorized after privacy/blocker checks, no PR or merge. Forecast: ~200 authored lines; checks: Python unittest, npm test, CI and document readback.

## Specs
S1. «Verificá el HEAD y la CI del PR #3, incorporá la suite Python a CI y, si todo pasa sin bloqueantes, ejecutá el merge.»
S2. «Documentá el hallazgo de CSI para MT7916 utilizando el código fuente oficial de MediaTek como referencia primaria.»
S3. «Prepará y avancemos con EXP-06: inventario de observabilidad del firmware actual mediante la GUI y las solicitudes legítimas que esta realiza.»
S4. «Guiame paso a paso en aquellas operaciones que requieran mi intervención física o interacción con el dispositivo.»
S5. «Conservá separados los resultados observados, las hipótesis y las capacidades documentadas por el fabricante.»
S6. «No modifiques firmware, configuración ni credenciales. No cierres artificialmente ningún gate.»
S7. «El objetivo de esta etapa es comprender qué información podemos extraer del ZTE en su estado actual y reducir la incertidumbre sobre una futura ruta de acceso a CSI.»
S8. «Avancemos sin sobreingeniería.»
S9. «Consolidá estos hallazgos en EXP-06.»
S10. «Evaluá cómo podemos aprovechar la sesión autenticada existente del navegador para automatizar consultas de solo lectura.»
S11. «Proponé una prueba mínima de adquisición de telemetría HTTP, reutilizando exclusivamente las solicitudes legítimas ya observadas.»
S12. «Si es viable, avancemos con una prueba puntual y verificable, solicitando mi intervención cuando corresponda.»
S13. «No extraigas ni persistas credenciales o cookies. No pruebes endpoints ocultos, no realices fuerza bruta, no modifiques configuraciones ni firmware y no inicies polling continuo todavía.»
S14. «Mantené G0–G3 abiertos y separá evidencia de hipótesis.»
S15. «Incorporá la extracción y validación de estos campos en la misma consulta puntual. No necesitamos solicitudes adicionales.»
S16. «Prepará el código para ejecutar manualmente en la consola de Brave. Mantené todas las restricciones propuestas: una solicitud, mismo origen, timeout, sin exportar credenciales, sin persistencia ni reintentos.»
S17. «Ante una estructura inesperada, detenerse.»
S18. «Consolidá esta evidencia real, cerrá la tarea de adquisición puntual y actualizá el checkpoint.»
S19. «Proponé la siguiente etapa mínima para convertir esta adquisición puntual en una serie temporal experimental controlada.»
S20. «No inicies polling ni nuevas consultas automáticamente. No implementes herramientas todavía. G0–G3 permanecen abiertos.»
S21. «Consolidá el estado actual de EXP-06, diferenciando la adquisición puntual validada sobre hardware real de la serie temporal preparada pero todavía no ejecutada.»
S22. «Actualizá el checkpoint, Engram y la documentación de continuidad.»
S23. «Revisá el estado de Git, los commits locales y la evidencia anonimizada. Si no hay bloqueantes ni información sensible, publicá la rama de trabajo sin hacer merge.»
S24. «Dejá explícitamente identificado el próximo paso: ejecutar la serie temporal de siete muestras, previamente revisada y con 20/20 pruebas sintéticas aprobadas.»
S25. «Mantené G0–G3 abiertos. No inicies nuevas consultas, experimentos ni implementaciones.»

## Tasks
T1 | S1,S6,S8 | bounded worker + parent verification | done | commit cac2f4d2f38be9eb091bd78dc3e90dc5ceb9330f; parent/worker/independent Python32/32+JS37/37 PASS; native approved/acknowledged review-3a3efb3fc15e4eaf, authority burned. Risk: item 5 (CI environment).
T2 | S1 | parent | done | CI47676868726SUCCESS including Python3.13, motor/build/UI; fresh HEAD cac2f4d MERGEABLE/CLEAN, no reviews/comments/blockers; PR3 MERGED ce14a6220c428a969f1351d87cbddc5c5f8ce7ab.
T3 | S2,S5,S7 | parent fallback | done | commit c27856c; CSI note readback five links/eight symbols/immutable primary sources PASS; assess passive/reviewDuefalse. Worker blocked before reads/writes by skill policy; parent completed permitted small fallback.
T4 | S3,S4,S5,S6,S7,S8 | parent fallback | done | commit 721c8a6; protocol/result template, index/state cross-links; four-doc/30-link readback + diff --check PASS; assess passive/reviewDuefalse.
T5 | S3,S4,S5,S6,S7,S9,S14 | parent + human | done | commit 9981600; manual GUI/XML results and three AP5 readings consolidated with provenance; arithmetic/3docs24links/diffcheck PASS; native assess passive/notdue. No original XML independently examined.
T6 | S10,S11,S12,S13,S14,S15,S16,S17,S18,S19,S20 | parent + human | done | real operator-run BravePASS consolidated in commit03f59f5 and checkpoint odd/checkpoints/exp06-2026-12-06.md; exact sample/timing and5docs29links PASS. Finite seven-sample series proposed only, no requests/tools started. No raw XML independently examined.

T7 | S10,S11,S12,S13,S14,S24 | parent + independent verifier | done: prepared, NOT executed | seven-sample Brave block delivered previously; RED1/20 then GREEN20/20 syntheticVM+syntax PASS; independent review PASS, no live series. Exact reviewed code preserved in Engram3466, SHA2561f99a11a62a45c068fb652acf7f9dd2c40646f26860e66ca103b4e188f4a1d37; no permanent tool.
T8 | S21,S22,S23,S24,S25 | parent | in_progress | close continuity/privacy-check and publish branch only, no PR/merge; explicit human pause applies to every device/series action.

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
L3 — Worker added only three workflow lines; worker Python32/32 and JS37/37 PASS. Parent spot check Python32/32(16.013s), JS37/37 and diff --check PASS. Hosted3.13 was pending at that point. Independent verifier launched. Preliminary assess could not assess ambient untracked tracker; normalized with explicit staging and committed-range selector. Premature inspect of old candidate stopped with acknowledged_predecessor_passive_delta; no authority created or recovery attempted. Worker admission initially rejected missing standalone Allowed edit surfaces heading; fixed only heading and admitted, no writer executed twice.
L4 — Independent verifier Python32/32(16.075s), JS37/37 PASS in isolated TMPDIR. Its status-drift blocker is attributed to parent's concurrent tracker edit, not candidate changes; no rerun needed. CI work-unit review from3ccfaf5 approved/acknowledged, review-3a3efb3fc15e4eaf; authority burned. Forecast pi_host_relay/1model_run/review-reliability; no findings. Pushcac2f4d succeeded, CI47676868726SUCCESS including Python3.13/build/UI. Fresh PR HEAD remainedcac2f4d, CLEAN/MERGEABLE, no comments/reviews; exact-head merge succeeded. PR3 MERGED at2026-12-06T17:06:52Z, ce14a6220c428a969f1351d87cbddc5c5f8ce7ab. Existing Node20actions annotation nonblocking; no action versions changed. New branch feat/exp06-observability from origin/main, no additional publication requested.
L5 — Documentation worker blocked before repository reads/writes by its external-skill policy, no retry or bypass. Parent had already read that skill successfully and completed small understood note inline. Immutable MediaTek source already inspected by parent; no device access. Human step1 requested GUI menu/page inventory with redaction, no response yet.
L6 — CSI note c27856c verified five links, exact immutable primary sources and eight code symbols; EXP-06 protocol 721c8a6 verified with CSI/index/state across four docs/30 links. Both committed-range assessments passive/non_executable_only/reviewDuefalse. No meaningful RED/runtime tests for passive prose; existing behavior suites not repeated for docs-only edits. No scripts/tools/dependencies/device modifications. Post-merge main CI47677122657SUCCESS atce14a62 additionally confirmed. New documentation commits remain local, unpublished. Human guidance was pending then; no observations invented, no gate closed. Risk for executable change: item5(CI), independently verified and natively approved. No executable behavior changed in documentation units.
L7 — New requested actions/limits (verbatim; device identifiers/account details intentionally not copied):
«Consolidá estos hallazgos en EXP-06.»
«Evaluá cómo podemos aprovechar la sesión autenticada existente del navegador para automatizar consultas de solo lectura.»
«Proponé una prueba mínima de adquisición de telemetría HTTP, reutilizando exclusivamente las solicitudes legítimas ya observadas.»
«Si es viable, avancemos con una prueba puntual y verificable, solicitando mi intervención cuando corresponda.»
«No extraigas ni persistas credenciales o cookies. No pruebes endpoints ocultos, no realices fuerza bruta, no modifiques configuraciones ni firmware y no inicies polling continuo todavía.»
«Mantené G0–G3 abiertos y separá evidencia de hipótesis.»
L8 — Human reports Ubuntu Internet via Wi-Fi plus direct Ethernet to ZTE LAN1, overlapping subnets with route checked using ip route get; 5GHz experimental phone connected. HW V9.0.5/FW V9.0.0P1_ANTEL/bootV1.0.0/Agent and apparently unsynchronized clock confirmed by operator, not independently queried. Legitimate _type=menuData&_tag=wlan_status_lua.lua returns HTTP200 XML: OBJ_WLANAP_ID(eight logical APs), OBJ_WLANCONFIGDRV_ID(BSSID/RealRF/ChannelInUsed/packet+byte counters), OBJ_WLANSETTING_ID(RD1/RD2). OBJ_ACCESSDEV_ID came from separate request with name not yet known. Channels10/52; exact mapping not independently examined. AP5 RXpackets2517,2635,2793; TXpackets1187,1257,1360; RXbytes677174,685148,695494; TXbytes261566,268972,278626. No exact intervals, rates unavailable. RSSI/SNR/MCS/CSI not found in examined responses, no absence-of-capability conclusion. No raw XML/credentials/cookies stored. New request supersedes old blanket no-replay protocol only for separately reviewed single legitimate read-only request; never permits guessed route/body, hidden endpoints or continuous polling.
L9 — Commit9981600 consolidates report and pending one-shot proposal. Local arithmetic verified adjacent/total deltas: RXpackets118/158/276, TXpackets70/103/173, RXbytes7974/10346/18320, TXbytes7406/9654/17060. Three-doc24link checks + whitespace PASS; native committed assessment from4b9fd3a passive/non_executable_only/reviewDuefalse. No runtime RED/suites applicable to passive prose; no new executable code or device requests. Next human action: inspect existing WLAN request General/Payload only, report browser, method, sanitized pathname and whether _type/_tag are query/form parameters; never send headers, full URL/query, cookies, tokens, HAR or cURL. Exact XML AP5 mapping is also pending before any allowlisted parsing code. Proposed one request in same-origin browser context, no redirect/retry/loop,5s local timeout, selected counters+host start/end times only; not yet run.
L10 — Operator confirmed Brave on Ubuntu, GET /, query _type=menuData&_tag=wlan_status_lua.lua plus _. Procedure approved. Operator then confirmed OBJ_WLANCONFIGDRV_ID consecutive ParaName/ParaValue pairs, exact _InstID=DEV.WIFI.AP5, WLANViewName=DEV.WIFI.RD2, counters TotalPacketsReceived/TotalPacketsSent/TotalBytesReceived/TotalBytesSent and ChannelInUsed. New requirements quoted verbatim: «Incorporá la extracción y validación de estos campos en la misma consulta puntual. No necesitamos solicitudes adicionales.» «Prepará el código para ejecutar manualmente en la consola de Brave. Mantené todas las restricciones propuestas: una solicitud, mismo origen, timeout, sin exportar credenciales, sin persistencia ni reintentos.» «Ante una estructura inesperada, detenerse.»
L11 — Console snippet prepared only in session temporary files for tests and chat delivery, not installed or committed as a collector. Single fetch from exact allowlisted same-origin prior Resource Timing URL; preserve existing _, use native same-origin credentials, redirect:error/no-store/5s abort, no cookie reads/persistence/retries. Select exact AP5/RD2 and decimal counters, BigInt precision, allowlisted output only. Independent Risk:item2 review found trimming accepted padded IDs and nested IF_ERRORID accepted; both fixed in one correction batch and blocker-specific recheck PASS. Parent and independent node syntax +23syntheticVMcases exit0; mock DOMParser, no real browser/parser/router interaction. Real single execution remains human-blocked. Do not bypass Brave paste protection, reload to generate new requests, copy cookies or auto-retry on STOP.
L12 — New user instruction (verbatim): «Consolidá esta evidencia real, cerrá la tarea de adquisición puntual y actualizá el checkpoint.» «Proponé la siguiente etapa mínima para convertir esta adquisición puntual en una serie temporal experimental controlada.» «No inicies polling ni nuevas consultas automáticamente. No implementes herramientas todavía. G0–G3 permanecen abiertos.» Human reports real BravePASS: UTC2026-12-06T18:52:14.251Z→18:52:14.367Z, monotonic74906.2→75022ms,115.8ms,HTTP200,DEV.WIFI.AP5/RD2,channel52,RXpackets4208,TXpackets2063,RXbytes953744,TXbytes349436. Raw XML/network trace not received; record as real operator-executed reported evidence, not independent replay.
L13 — Checkpoint/report preserve sample exactly; local Decimal timing115.8ms and UTC116ms reconciled, five-doc29link+whitespace PASS. Initial structural check failed a literal prose assertion (report said sin solapamiento ni reintentos rather than sin reintentos); wording clarified without weakening the check and rerun PASS. Initial shell lacked errexit and still made local03f59f5 after that check failure; no publication; final check used set-e. No source behavior changes, so runtime suites not repeated and no meaningfulRED; no browser/device query/capture/polling/tool implemented. T6 closes acquisition, not gates. Next-stage proposal: seven nominal samples every10s over60s, sequential/max7/no retries, actual host windows and six counter deltas, stableAP5/RD2/channel52, stop errors/decrease/context change; needs fresh approval, no runnable authorized device work.
L14 — Subsequent human approval (verbatim): «Aprobamos la línea base de siete muestras durante 60 segundos.» «Reutilizá el código de adquisición puntual ya validado, manteniendo sus controles y restricciones.» «Registrá por muestra los tiempos UTC y monotónicos, duración HTTP, canal y cuatro contadores de AP5.» «Calculá los incrementos y tasas de paquetes/s y bytes/s utilizando los intervalos monotónicos reales.» «Sin solicitudes solapadas, reintentos ni modificaciones del dispositivo. Detener ante cualquier inconsistencia.» «Prepará el bloque para ejecución manual en Brave. No agregues dependencias ni herramientas permanentes.» «Conservá G0–G3 abiertos y no atribuyas las variaciones observadas a fenómenos RF.» Block prepared in temporary files and delivered in chat, preserving one-shot parser. RED one-shotcopy1/20pass exit1; adapted GREEN20/20pass+syntax exit0; independent verifier mxc7vln0-8-5bbp samechecksPASS/no materialblockers. Synthetic timers/DOMParser only, no live browser/network series. Guards include max7sequential, fixed0..60s schedule, no catchup if>1slate, visible/same context, channel52, nondecreasing/safe deltas, partialSTOP allowlisted, no persistence/retries. Exact block preserved in Engram3466, not dependent on temporary-file survival.
L15 — Session-close request (verbatim):
Cerramos la sesión de trabajo del laboratorio ZTE por hoy.

1. Consolidá el estado actual de EXP-06, diferenciando la adquisición puntual validada sobre hardware real de la serie temporal preparada pero todavía no ejecutada.
2. Actualizá el checkpoint, Engram y la documentación de continuidad.
3. Revisá el estado de Git, los commits locales y la evidencia anonimizada. Si no hay bloqueantes ni información sensible, publicá la rama de trabajo sin hacer merge.
4. Dejá explícitamente identificado el próximo paso: ejecutar la serie temporal de siete muestras, previamente revisada y con 20/20 pruebas sintéticas aprobadas.

Mantené G0–G3 abiertos. No inicies nuevas consultas, experimentos ni implementaciones.

Entregame un resumen breve del cierre, estado del repositorio, pendientes y punto exacto de reanudación.

No ampliemos el alcance. Cerramos la jornada.
