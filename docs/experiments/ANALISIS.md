# Análisis offline y marcadores EXP-05

El analizador sólo produce agregados de una sesión local completa. No transmite datos, no usa sudo y no modifica la captura ni el manifiesto. Requiere la sesión privada producida por [adquisición](INSTRUMENTOS.md), no los archivos de texto históricos EXP-02/03.

## Analizar una sesión finalizada

```bash
python3 tools/zte_analyze.py analyze --session capturas/exp04-baseline
```

Valida esquema/estado del manifiesto, tamaño y SHA-256 antes de interpretar PCAP clásico Ethernet/IPv4/UDP. Una sesión fallida o aún activa no es una entrada válida. Un hash coincidente no demuestra autenticidad del emisor, sincronización de relojes ni completitud del tráfico.

El resumen cuenta paquetes y términos de una lista fija, distingue descartes del parser y contadores reportados por tcpdump, y calcula intervalos Timer/Work desde tiempos de los paquetes. No imprime payloads, direcciones, nombres de dispositivos ni valores extraídos de AssocRate. Las marcas de términos son presencia textual, no mediciones RF ni conformidad de protocolos.

Formatos/enlaces no soportados o paquetes fragmentados/truncados deben quedar rechazados o contados explícitamente, nunca interpretados como eventos completos. El instrumento no reconstruye fragmentación IP ni mide RSSI/SNR/CSI. Los contadores del kernel describen al backend de captura, no pérdidas de extremo a extremo.

## Marcar acciones humanas

Mientras una sesión EXP-05 está capturando:

```bash
python3 tools/zte_analyze.py mark --session capturas/exp05-client --phase baseline
# Sólo después de la acción voluntaria sobre el cliente experimental:
python3 tools/zte_analyze.py mark --session capturas/exp05-client --phase disconnected
python3 tools/zte_analyze.py mark --session capturas/exp05-client --phase reconnected
python3 tools/zte_analyze.py mark --session capturas/exp05-client --phase recovery
```

Los únicos nombres de fase aceptados son esos cuatro. Cada marca crea un archivo privado exclusivo separado, con UTC y reloj monótono del host; no se añade texto libre ni se modifica la evidencia anterior. Los nombres de fase describen lo reportado por el operador, no verifican por sí mismos el estado del cliente. Si la acción ocurrió antes de pulsar confirmar o ejecutar el comando, registrar esa incertidumbre en el informe.

Al analizar se muestran las fases y sus desplazamientos temporales, sin asumir sincronización con el reloj del ZTE. No reutilizar sesiones de otro arranque del host para correlación monótona. No insertar marcas retrospectivas como si hubieran ocurrido durante la captura.

## Secuencia EXP-05

1. Confirmar cliente experimental y su estado conectado; no intervenir sobre el Wi-Fi habitual de Ubuntu.
2. Lanzar captura distinta de EXP-04, con mismo preflight/filtro/límites y autorización de privilegios correspondiente.
3. Registrar línea base; pedir desconexión voluntaria y marcar cuando se confirme.
4. Pedir reconexión, marcar confirmación y observar recuperación.
5. Dejar finalizar el timeout, analizar y comparar ventanas antes/después; conservar resultados negativos.

No se envían tramas de desautenticación, no se cambia firmware ni se infiere causalidad sólo por coincidencia temporal. La validación real se documenta aparte: los fixtures sintéticos no son evidencia del dispositivo.
