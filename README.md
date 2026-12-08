MICGD RESEARCH — APLICACIÓN LOCAL
=================================

CONTENIDO
- index.html: estructura de la aplicación.
- styles.css: diseño visual adaptable.
- app.js: buscador, filtros, fichas, estadísticas, importación/exportación y almacenamiento local.
- fuentes.json: 20 registros documentales iniciales y matriz de 12 criterios.

IMPORTANTE SOBRE LOS DATOS
El material recibido contiene fichas desarrolladas para las fuentes 1 a 20, pero no incluye el contenido de una fuente 21. Por ello, esta versión incorpora 20 registros y no inventa el documento que falta.
Los datos se han transcrito y normalizado a partir del texto facilitado. Los estados de verificación se han conservado con cautela y algunas fichas incluyen notas de comprobación. Los doce criterios se muestran como pendientes de evaluación individual: no se han inventado puntuaciones ni resultados criterio por criterio.
Las valoraciones descriptivas originales se conservan en el campo "Valoración".

CÓMO EJECUTAR EN WINDOWS
1. Descomprime MICGD_RESEARCH.zip en una carpeta.
2. Abre esa carpeta en el Explorador de archivos.
3. En la barra de dirección escribe cmd y pulsa Intro.
4. En la ventana de terminal ejecuta:
   python -m http.server 8000
5. Abre el navegador en:
   http://localhost:8000

Si el comando python no funciona, prueba:
   py -m http.server 8000

No abras index.html mediante doble clic: la aplicación carga fuentes.json mediante fetch y necesita un servidor local, aunque no necesita internet ni dominio para funcionar.

FUNCIONES
- Panel de control con indicadores y últimas incorporaciones.
- Biblioteca con búsqueda, filtros y ordenación.
- Búsqueda avanzada por texto, autor, periodo, tipología, temática y estado.
- Ficha individual de cada documento.
- Alta, edición y eliminación de fuentes.
- Matriz de los doce criterios documentales.
- Estadísticas descriptivas.
- Exportación CSV y copia JSON.
- Importación CSV y restauración JSON.
- Persistencia local en el navegador mediante localStorage.

LIMITACIONES
- Los cambios quedan guardados en el navegador y dispositivo donde se realizan; no se sincronizan entre integrantes.
- La aplicación no consulta directamente Scopus, Dialnet, Google Académico ni otras bases de datos.
- Los enlaces de las publicaciones originales requieren conexión a internet.
- La importación CSV añade registros; la importación JSON sustituye el catálogo actual.
- Exporta periódicamente una copia JSON para evitar perder cambios.

CSV
El exportador usa punto y coma como separador y codificación UTF-8. El archivo puede abrirse con Excel o LibreOffice Calc.
