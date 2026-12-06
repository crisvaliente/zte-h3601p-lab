# MT7916: una ruta CSI documentada, no validada en el ZTE

MediaTek publica una implementación de exportación CSI con tratamiento explícito para MT7916. Es fundamento para investigar la familia de radio identificada en nuestra placa, **no evidencia de que el firmware ANTEL incluya o permita esa interfaz**. No se activó CSI ni se modificó el dispositivo.

## Referencias primarias reproducibles

Repositorio del fabricante: `mediatek/mtk-openwrt-feeds`. Corte consultado: commit `fed7034f0330ac62f9777396f0dd14e4bbca7ce8`.

- [Notas de versión oficiales](https://github.com/mediatek/mtk-openwrt-feeds/blob/fed7034f0330ac62f9777396f0dd14e4bbca7ce8/autobuild/autobuild_5.4_mac80211_release/Readme.md): sección Wi-Fi 6, Filogic 630/MT7916 como chip PCIe AX3000 y release MP2.3 de 2024-05-10 con `CSI (Connac2)`.
- [Parche oficial CSI](https://github.com/mediatek/mtk-openwrt-feeds/blob/fed7034f0330ac62f9777396f0dd14e4bbca7ce8/autobuild/autobuild_5.4_mac80211_release/package/kernel/mt76/patches/1001-wifi-mt76-mt7915-csi-implement-csi-support.patch): implementación concreta, no solo anuncio comercial. El nombre del directorio `mt7915` no excluye MT7916: contiene comprobaciones explícitas para este último.

| Ubicación dentro del parche | Evidencia comprobable |
|---|---|
| `mt7915/Makefile` e inicialización | Compilación con `CONFIG_MTK_VENDOR`, inclusión de `vendor.o` y registro de comandos vendor |
| `mt76_connac_mcu.h` | `MCU_EXT_CMD_CSI_CTRL` y `MCU_EXT_EVENT_CSI_REPORT` |
| `mt7915/mcu.c` | `mt7915_mcu_report_csi`, ramas `is_mt7916`, recepción y ensamblado de segmentos |
| `mt7915/vendor.c` | Comando wiphy `MTK_NL80211_VENDOR_SUBCMD_CSI_CTRL`, control y extracción mediante netlink vendor |
| `mt7915/mt7915.h` y `mcu.h` | Componentes complejas `data_i`/`data_q`, metadatos de ancho, cadenas, RSSI y SNR |
| `mt7915/debugfs.c` | `csi_stats`: estado de activación/conteo/filtros; **no** es el flujo de coeficientes CSI |

La ruta documentada enlaza espacio de usuario, driver y eventos del firmware de radio. Su existencia exige una combinación compatible; instalar un driver upstream o disponer de shell no garantiza exportación CSI. Esta nota no es una receta de compilación, flasheo ni activación.

## Separación de evidencia

| Clase | Qué sabemos | Qué no permite concluir |
|---|---|---|
| Observación local documentada | Inscripción MT7916AN en la inspección de placa, según [estado del laboratorio](../ESTADO-ACTUAL.md) | No identifica por sí sola el driver, firmware interno ni opciones de compilación |
| Capacidad documentada por MediaTek | Existe código de exportación CSI con ramas MT7916 | No demuestra compatibilidad de la variante ANTEL ni que esa interfaz esté instalada |
| Hipótesis fundamentada | La familia de radio podría permitir una ruta de extracción si existe pila compatible y acceso autorizado | No es una capacidad disponible verificada en nuestro equipo |
| Incógnitas | Kernel, driver, firmware de radio, API instalada, permisos, formato y calibración efectivos | No corresponde afirmar soporte ni ausencia de CSI |

La [ficha oficial ZTE](https://www.zte.com.cn/global/product_index/smart_home_en/home_router/zxhn-h3601p/zxhn-h3601p.html) documenta Wi-Fi 6, 2×2, 160 MHz en 5 GHz y EasyMesh, no una API CSI. El [certificado WFA119454](https://api.cert.wi-fi.org/api/certificate/download/public?variantId=113778) menciona Linux y capacidades de interoperabilidad del producto certificado; no identifica la pila ANTEL de nuestra unidad. Beamforming no implica acceso del usuario a estimaciones del canal.

## Qué medición sería cada cosa

- **Telemetría de enlace:** RSSI, canal, MCS y contadores no equivalen a una respuesta compleja del canal.
- **CSI / CFR:** información del canal; una respuesta frecuencial compleja debe interpretarse con su mapeo de tonos, cadenas y formato efectivo.
- **CIR:** representación temporal potencialmente derivable de una CFR adecuada, condicionada a cobertura de frecuencias, calibración y errores de fase. No sería automáticamente una medición independiente ni una distancia fiable.
- **I/Q crudo:** muestras temporales de la señal recibida. Los arrays I/Q de un reporte CSI no demuestran acceso al flujo crudo del ADC/baseband.

## Próximo paso

Inventariar las superficies de estado que expone el firmware actual mediante EXP-06, cuyo protocolo se prepara por separado. Separar lo visible en la GUI de lo devuelto por sus solicitudes legítimas y de lo inferido. No activar CSI, cargar módulos, probar comandos vendor, cambiar configuración ni cerrar G0–G3 a partir de esta referencia.
