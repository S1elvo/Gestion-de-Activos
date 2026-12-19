# Plataforma de Gestión de Activos · ACT010-B

Aplicación docente construida con **React + TypeScript + Vite**, con procesamiento y cálculo local en el navegador. Preparada para publicarse en **GitHub Pages** sirviendo desde `main` / `/docs`.

## Estructura clave
- `src/core/`: motor de calidad, cohorte, indicadores, Pareto, Jack Knife, backlog y validación.
- `src/components/` y `src/App.tsx`: vistas, filtros, carga de CSV, exportación/importación JSON.
- `public/data/`: CSV de referencia exportados del caso (`00_Descarga_CMMS.csv` a `07_Lote_prueba.csv`) para probar la importación local.
- `reference/`: libro Excel (`Gestion_Activos_Excel_Completo.xlsx`) y guía (`Guia_plataforma_IA_CSV_y_presentacion.pdf`).
- `tests/`: pruebas unitarias con Vitest (`engine.test.ts`).
- `docs/`: salida estática para GitHub Pages (incluye `.nojekyll`).

## Instalación y pruebas locales
```bash
npm install
npm test
npm run build
npm run preview
```

## Subir a GitHub y publicar en GitHub Pages
1. Sube el proyecto a tu repositorio en la rama `main` (asegúrate de ejecutar `npm run build` antes para actualizar `docs/`).
2. En GitHub, ve a **Settings > Pages**.
3. En **Build and deployment**, selecciona:
   - **Source:** `Deploy from a branch`
   - **Branch:** `main` / carpeta `/docs`
4. Guarda y abre `https://<TU_USUARIO>.github.io/<TU_REPO>/`.

## Notas de validación y cierre
- Revisa `PENDIENTES_PARA_CIERRE.md` para contrastar las reglas RCM con `Diagrama_RCM_II.pdf` y confirmar la rúbrica vigente antes de la entrega final.
- Si cargas tus propios CSV o el lote 07 desde la interfaz, verifica que no se dupliquen avisos al reaplicar el lote.
