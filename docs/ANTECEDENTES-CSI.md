# Antecedentes: CSI en chips MediaTek

Relevamiento del 28/11/2026 para el gate G6. Es una búsqueda rápida y no exhaustiva: que algo no aparezca acá no prueba que no exista.

## Corrección

En notas anteriores figuraba que extraer CSI de un MT7916 "sería un aporte original". **No es así:** ya hay una herramienta publicada que lo hace, aunque con firmware cerrado. Lo que queda abierto es más acotado (ver al final).

## Lo que ya existe

### ZTECSITool (MT7916, firmware cerrado de ZTE)

- Paper: Wang et al., *Wi-Fi Sensing Tool Release: Gathering 802.11ax Channel State Information from a Commercial Wi-Fi Access Point*, arXiv:2506.16957, 2025. https://arxiv.org/abs/2506.16957
- Software: https://github.com/WiFiZTE2025/ZTE_WiFi_Sensing
- Equipos: access points ZTE de la serie AX3000 (E2631 y SR6110). El paper los describe como basados en MT7916. No menciona el H3601P.
- Alcance: hasta 160 MHz y 512 subportadoras, con 3 antenas en 5 GHz y 2 en 2,4 GHz.
- Acceso: el firmware original no alcanza. Hace falta un firmware experimental que se pide a los autores enviando un número del equipo; no se puede descargar. Los comandos y los datos viajan por UDP.
- Autores: laboratorio de redes móviles en Shenzhen, con correo de zte.com.cn, más gente de China Mobile.

**Para este proyecto:** sirve como referencia de qué esperar de un MT7916 (subportadoras, cadenas, formato), pero no es un camino abierto ni aplica directamente a un router de Antel.

### MtkCSIdump (mt76 abierto, probado en MT7981)

- https://github.com/MtkWifiRev/MtkCSIdump · hilo en el foro de OpenWrt: https://forum.openwrt.org/t/csi-extraction-for-mediatek-based-wi-fi-chipsets/244703
- Funciona solo con parches en el driver mt76, sin tocar el firmware. Probado en OpenWrt One y Xiaomi Mi AX3000T, ambos con MT7981. Los autores esperan que funcione en otros chips.
- Derivado: ekstra-csi, con más metadatos, probado en OpenWrt One con OpenWrt 24.10. https://forum.openwrt.org/t/ekstra-csi-full-metadata-csi-extraction-for-mt76-on-openwrt/247100

### Router CSI Toolkit (MT7986)

- CSI de 80 MHz y 256 subportadoras desde un GL.iNet GL-MT6000, con un parche de CSI para mt76 de un fork de OpenWrt. Scripts con licencia MIT y dataset en Zenodo. https://www.rtl-sdr.com/router-csi-toolkit-capturing-80-mhz-wi-fi-channel-state-information-from-a-gl-mt6000-router/

### Parches de MediaTek

- Los feeds de OpenWrt de MediaTek incluyen un parche "wifi: mt76: mt7915: csi: implement csi support" (2022) y la herramienta `mt76-vendor` con comandos de CSI. https://git01.mediatek.com/plugins/gitiles/openwrt/feeds/mtk-openwrt-feeds/
- **Verificado (28/11/2026):** el driver `mt7915` de mt76 (github.com/openwrt/mt76) maneja también al MT7916: tiene sus IDs PCI (`0x7906` y `0x790a`) y mapas de registros propios (`mt7916_reg`, `mt7916_offs` en `mt7915/mmio.c`). O sea, el MT7916 tiene driver abierto en OpenWrt.
- **Sin verificar:** que el parche de CSI funcione con el MT7916. Nadie lo reportó, ni a favor ni en contra.

### El riesgo principal: el firmware del chip

El chip Wi-Fi corre un firmware propio de MediaTek, cerrado. Los parches de mt76 solo le piden los datos de CSI; si el firmware no atiende ese pedido, no hay CSI.

- En el hilo de MtkCSIdump, un usuario lo reprodujo en un MT7986 (BananaPi-RP3), pero tuvo que parchear el firmware: el comando de CSI no estaba habilitado, aunque el código existía.
- Otro usuario, en un GL-MT6000, obtuvo CSI solo de 20 MHz con un cliente de 80 MHz, sin respuesta en el hilo.
- Del MT7915 y el MT7916 no hay reportes.
- Las instrucciones de MtkCSIdump para el OpenWrt One piden copiar archivos de firmware específicos del MT7981 (`rom_patch`, `wa`, `wm`, `wo`) que publican en sus releases.

**Conclusión:** el primer experimento de G6 no es "sacar CSI", sino una pregunta más chica: ¿el firmware del MT7916 responde al comando de CSI? Si responde, el camino está abierto. Si no, hace falta otro firmware o parchearlo, y eso es otro proyecto.

## Qué queda como posible aporte

1. **CSI del MT7916 con el driver abierto** (mt76 + OpenWrt), sin el firmware cerrado de ZTE. No encontré a nadie que lo haya documentado.
2. **En un router de ISP que se consigue gratis**, con todo el proceso documentado gate por gate.
3. **Comparación contra ZTECSITool:** si los dos caminos dan datos del mismo chip, se pueden contrastar formatos y calidad.

Si G1 muestra que el equipo tiene MT7915, el aporte 1 se debilita, porque ese camino está más transitado. El aporte 2 sigue en pie.

## Pendientes antes de G6

- [ ] Confirmar el chip Wi-Fi en G1.
- [x] Confirmar que mt76 maneja al MT7916 (sí, driver `mt7915`).
- [ ] Ver si el firmware oficial del MT7916 (linux-firmware) atiende el comando de CSI.
- [ ] Leer el paper de ZTECSITool completo: formato del reporte y configuración.
- [ ] Repetir esta búsqueda antes de empezar G6: el tema se mueve rápido.
