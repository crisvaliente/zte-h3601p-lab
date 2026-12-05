# Hipótesis e incertidumbres

Ninguna entrada declara un gate aprobado. Se conserva también lo refutado para no recuperar supuestos históricos como hechos.

| ID | Proposición y estado | Base y límite | Contraste pendiente, sujeto a autorización |
|---|---|---|---|
| H-01 | Winbond W25N02KV describe la flash del equipo: **contradicha** | Perfil histórico frente a inscripción Spansion de la bitácora | Verificar lectura visual y datasheet; no deducir geometría por nombre ni tamaño de archivo |
| H-02 | Dos antenas son de 2,4 GHz y tres de 5 GHz: **hipótesis** | Se reportaron cinco antenas; no se trazaron líneas RF | Documentar recorrido/conexiones; no inferir bandas por cantidad o posición |
| H-03 | `OssHadbgScanTimer/Work` realiza escaneo RF: **no demostrado** | Periodicidad local de ~10,02 s; el nombre no prueba su función | Buscar evidencia funcional independiente y controles; no provocar escaneos en esta etapa |
| H-04 | `AssocRate=433000` tiene una unidad conocida: **pendiente** | Campo presente; no hay definición de unidad corroborada | Fuente documental o contraste controlado; no convertir el valor todavía |
| H-05 | MT7916AN permite extraer CSI en este firmware: **no demostrado** | Inscripción y antecedentes no prueban acceso al dato | Distinguir silicio, driver, firmware de radio, firmware del router e interfaz expuesta |
| H-06 | HTTP autenticado implica privilegios administrativos: **no demostrado** | Autenticación reportada; HTTP 200 local no delimita permisos | Documentar funciones oficialmente accesibles sin ensayar bypass ni credenciales |

## Registro de cambios

Para cambiar un estado, citar experimento/evidencia, fecha, responsable y qué observación permitiría refutar la conclusión. No borrar el estado anterior ni tratar ausencia de términos en un log como ausencia de capacidad del dispositivo.
