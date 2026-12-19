# Pendientes para cerrar la validación con el grupo

La plataforma se construyó con la guía PDF y el libro Excel que se adjuntaron en esta conversación. El libro contiene tablas de datos y hojas de cálculo suficientes para levantar un primer prototipo y comparar los controles numéricos. La guía, sin embargo, solicita verificar también los archivos originales de entrada.

## Archivos que faltan

1. **Los ocho CSV originales de `Adjuntos_CMMS`:**
   - `00_Descarga_CMMS.csv` — 1.587 filas.
   - `01_Maestro_activos.csv` — 6 filas.
   - `02_Parte_operacion.csv` — 72 filas.
   - `03_Fallas_confirmadas.csv` — 50 filas.
   - `04_Cartera_OT.csv` — 10 filas.
   - `05_Capacidad_semanal.csv` — 15 filas.
   - `06_Tratamientos.csv` — 6 filas.
   - `07_Lote_prueba.csv` — 4 filas.

   El prototipo parte con tablas equivalentes extraídas del Excel. Cuando se reciban los CSV originales, deben cargarse desde **Cargar mis CSV** y volver a ejecutar la validación.

2. **`Diagrama_RCM_II.pdf`**: la guía (página 9) pide leer este diagrama antes de implementar las ramas RCM. Las decisiones visibles en la plataforma se trasladaron desde el Excel, pero no se ha verificado el árbol contra ese PDF.

3. **`Rubrica_cierre_Excel_plataforma_video.pdf`**: la guía indica que contiene los descriptores de evaluación de la etapa digital y audiovisual.

4. **Documentos del curso citados en la página 19 de la guía**, si se requiere una revisión integral de todo el trabajo: `Pauta_completar_Excel.pdf`, `Pauta_desarrollo_y_entrega_trabajo_final.pdf` y `Enunciado (actualizado).pdf`.

5. **Evidencia técnica para cerrar supuestos provisionales**: manuales del fabricante, umbrales de alarma, línea base de temperatura/vibración, margen P–F y condiciones reales de succión/NPSH. El propio Excel deja algunos de estos antecedentes como pendientes de validación.

## Preguntas concretas para el equipo

- ¿Pueden compartir los ocho CSV originales, sin editarlos en Excel?
- ¿Pueden compartir `Diagrama_RCM_II.pdf` y la rúbrica separada?
- ¿Los modos, severidades, hipótesis, intervalos y supuestos económicos del Excel ya fueron revisados y aprobados por el equipo?
- ¿Qué manuales o mediciones reales respaldan los umbrales de temperatura, vibración y el análisis de succión?
- ¿Quiénes serán responsables de revisar las decisiones técnicas, completar el registro de IA y aportar la evidencia individual del video?

## Estado de verificación

El motor de cálculo fue compilado de forma aislada con TypeScript y sus controles principales se ejecutaron con Node sobre los datos extraídos del Excel. Se reprodujeron los conteos de calidad, la cohorte, los indicadores del piloto U-600-P-009, los cortes Jack Knife, los líderes Pareto, el backlog y los totales del lote 07.

No se pudo ejecutar `npm install`, `npm test` ni `npm run build` en el entorno de construcción porque la descarga de dependencias npm agotó el tiempo de espera y no había paquetes disponibles en caché. Por eso no se afirma que el sitio completo ya esté compilado ni que Vitest haya corrido. En un equipo con conexión a npm, ejecutar los comandos del README antes de entregar.
