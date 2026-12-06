# Qué comemos

Prototipo para comparar cinco yogures de sabor natural. Permite elegir productos, nutrientes para cada eje, color y tamaño de los puntos, y mostrar valores por 100 g, por porción o por envase.

El catálogo mantiene los valores originales por porción y enlaces a sus fuentes. Los datos ausentes aparecen como tales. La normalización se calcula al mostrar la comparación.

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

- [Catálogo del piloto](data/piloto-yogures.json)
- [Auditoría de fuentes](docs/source-audit.md)
- [Comparación tabular](docs/piloto-yogures.md)

Las fuentes tienen sus propias condiciones de reutilización. El informe identifica licencias, fechas, procedencia, discrepancias y campos pendientes de verificación. La muestra permite explorar diferencias entre productos con distinto tenor graso, tamaño y formulación.
