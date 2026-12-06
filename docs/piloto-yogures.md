# Piloto · Yogures de sabor natural

Fuentes consultadas el 2026-11-10. Cada columna corresponde a una presentación concreta. La prueba incluye potes de distintos tamaños y variantes con distinto tenor graso y formulación.

## Por 100 g

| Dato | Ilolay | Tregar | Familia Beaudroit | Yogurísimo | Milkaut |
| --- | ---: | ---: | ---: | ---: | ---: |
| Envase | 350 g | 140 g | 400 g | 300 g | 300 g |
| Porción declarada | 200 g | 140 g | 200 g | 200 g | 200 g |
| Energía (kcal) | 57 | 79,29 | 83 | 81,5 | 76 |
| Carbohidratos (g) | 7,5 | 7,86 | 8,6 | 7 | — |
| Azúcares totales (g) | 7,5 | 7,14 | 8,6 | 5,75 | 7 |
| Azúcares añadidos (g) | 0 | 0 | 0 | 0 | — |
| Proteínas (g) | 5 | 5,29 | 5,4 | 6,5 | 5 |
| Grasas totales (g) | 0,8 | 3 | 3 | 3,15 | 3 |
| Grasas saturadas (g) | 0,5 | 2 | 1,7 | 1,8 | 1,85 |
| Grasas trans (g) | 0 | 0 | 0 | 0 | 0 |
| Fibra (g) | 0 | 0 | 0 | 0 | 0 |
| Sodio (mg) | 63 | 82,86 | 76 | 84 | 68 |

— indica dato ausente en la tabla usada. El cero conserva el valor informado. Las cifras por 100 g y por envase se calculan desde la porción y se redondean al mostrar.

## Presentaciones y fuentes

- **Ilolay** · Batido sabor natural, sin azúcar agregada, 350 g. Parcialmente descremado según la ficha comercial. La foto declara 0 g de azúcares añadidos. [Foto de etiqueta asociada al GTIN](https://images.openfoodfacts.org/images/products/779/078/796/0934/nutrition_es.14.full.jpg). [Presentación comercial](https://www.jumbo.com.ar/yogur-ilolay-cremoso-natural-350g/p).
- **Tregar** · Entero natural sin azúcar agregada, 140 g. La ficha oficial corresponde al pote de 140 g. El de 280 g de la auditoría anterior sigue pendiente de verificar. [Ficha técnica del fabricante para el pote de 140 g](https://www.tregar.com.ar/wp-content/uploads/2024/11/FICHA-TECNICA-INF-NUTRI-NATURAL-SIN-AZUCAR-TREGAR.pdf).
- **Familia Beaudroit** · Entero natural sin azúcar agregada, 400 g. Es el pote de 400 g de Coto. Su etiqueta declara una porción de 200 g. Contiene pectina cítrica. [Foto de la etiqueta del pote de 400 g](https://images.openfoodfacts.org/images/products/779/832/795/0193/nutrition_en.17.full.jpg). [Presentación comercial](https://www.coto.com.ar/productos/_/R-00503643-00503643-200).
- **Yogurísimo** · Griego sabor natural sin endulzar, 300 g. Entero estilo griego, reducido en lactosa, con almidón modificado y gelatina. [Tabla del fabricante](https://www.yogurisimo.com.ar/productos/naturales/sin-endulzar-300g/).
- **Milkaut** · Entero cremoso sabor natural, 300 g. Contiene almidón, gelatina y lactasa según Jumbo. Su ficha aporta un campo de azúcares y carece de carbohidratos y azúcares añadidos desglosados. Las saturadas quedan provisionales hasta revisar el pote. Jumbo informa 3,7 g por 200 g, equivalente a 1,85 g por 100 g. Se conserva la diferencia entre fuentes. [Campo estructurado Tabla Nutricional de Jumbo](https://www.jumbo.com.ar/yogur-milkaut-cremoso-natural-300g/p). [Open Food Facts](https://world.openfoodfacts.org/api/v3/product/7794820903612).

## Probar otra comparación

Desde la carpeta del proyecto, ejecutá `python scripts/comparar_yogures.py` para comparar las cinco marcas. Pasá de dos a cinco nombres para elegir columnas.

```powershell
python scripts/comparar_yogures.py tregar milkaut --base porcion
python scripts/comparar_yogures.py ilolay beaudroit yogurisimo --base envase
```
