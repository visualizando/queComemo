# Qué comemos

Comparador de alimentos dentro de una categoría. Incluye yogures, quesos crema y untables, cereales para desayuno, galletitas, alfajores y mayonesas. Se puede buscar por marca, nombre o código de barras y marcar varias marcas y tamaños disponibles mediante casillas. La selección puede ser individual, abarcar todos los resultados del filtro o incluir toda la categoría. Los valores se muestran por 100 g, por porción o por envase cuando constan los pesos.

El piloto conserva sus valores por porción. Los productos importados conservan los valores por 100 g del índice de Open Food Facts y enlazan a cada ficha. El guion en la tabla indica un dato ausente o en revisión.

El enlace de la comparación guarda la categoría, la selección, los filtros y la configuración del gráfico. Las imágenes para compartir se generan como PNG verticales de 1080 × 1350 píxeles. La tabla y el gráfico de barras se dividen en tarjetas cuando el contenido supera el espacio de una imagen.

## Probar localmente

Requiere Python 3. Abrí una terminal en la carpeta del proyecto y ejecutá

```powershell
python scripts/preparar_interfaz.py
python -m http.server 8841 --directory site/dist
```

Abrí [el comparador local](http://localhost:8841/).

## Publicación

Cada push a `main` publica `site/dist` mediante GitHub Actions en [GitHub Pages](https://visualizando.github.io/queComemo/). El workflow genera el catálogo desde el JSON original y verifica la sintaxis de JavaScript antes de publicar.

## Datos y auditoría

- [Catálogo de yogures](data/piloto-yogures.json)
- [Catálogo de quesos crema y untables](data/piloto-quesos-crema.json)
- [Fichas importadas de Open Food Facts](data/open-food-facts.json)
- [Vínculos industriales por GTIN](data/vinculos-industriales.json)
- [Auditoría de fuentes](docs/source-audit.md)
- [Comparación tabular](docs/piloto-yogures.md)

Las fuentes tienen sus propias condiciones de reutilización. El informe identifica licencias, fechas, procedencia, discrepancias y campos pendientes de verificación. La muestra permite explorar diferencias entre productos con distinto tenor graso, tamaño y formulación.

La base importada atribuye los datos a los colaboradores de [Open Food Facts](https://world.openfoodfacts.org/data) y se distribuye bajo [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Para actualizarla, ejecutá `python scripts/importar_open_food_facts.py` y luego `python scripts/preparar_interfaz.py`. GitHub Pages usa la copia versionada y la navegación no depende de la API.

La importación requiere país Argentina, GTIN válido, nombre, marca, una foto nutricional asociada, base en gramos y al menos cuatro valores utilizables. Aplica comprobaciones de unidades y coherencia para dejar en blanco datos dudosos. Las fotos quedan enlazadas y las fichas colaborativas pueden corresponder a envases o formulaciones anteriores. Cuando el GTIN coincide con un producto del piloto, se prioriza la ficha del piloto.

Los vínculos industriales se incorporan por GTIN exacto con foto de etiqueta, rótulo oficial o registro que documente el vínculo. Cuando figuran en la fuente se conservan el RNPA y el RNE. El árbol agrupa por elaborador cuando la fuente le atribuye expresamente ese rol. El [buscador de SIFeGA](https://www.argentina.gob.ar/anmat/regulados/alimentos/sifega/busqueda-publica) tiene cobertura variable por jurisdicción. [Verified by GS1](https://support.gs1.org/support/solutions/articles/43000734115-how-can-i-know-which-company-assigned-a-gs1-gtin-to-a-product-) permite identificar a quien asignó un GTIN.
