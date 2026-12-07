# Fase 0 · Auditoría de fuentes para yogures en Argentina

Consulta realizada el 10 de noviembre de 2026, hora de Buenos Aires. El archivo de SEPA corresponde al 6 de noviembre. Se eligieron tres archivos de comercios de ese día, la primera página de dos búsquedas de SIFeGA y ocho GTIN de SEPA para el cruce con Open Food Facts (OFF). Los porcentajes describen esas muestras dirigidas.

**DECIDIDO.** El catálogo común mantiene la identidad comercial, el registro regulatorio, el establecimiento y las observaciones de etiqueta como entidades distintas. El filtro editorial exige yogur natural y un envase individual confirmado de 200–300 g. Las ausencias se conservan como tales.

**PROPUESTO / POR VALIDAR.** Los ajustes al modelo están al final. Quedan por verificar la cobertura del sector, la vigencia de cada etiqueta y las condiciones de reutilización masiva de SIFeGA.

**FUERA DE ALCANCE.** Interfaz, ingesta completa, cálculo de sellos, ranking nutricional y reconstrucción de propiedad societaria.

## Resultados

| Medida | Resultado |
| --- | --- |
| SEPA, recorte de tres comercios | 1.096.171 registros CSV leídos, 6 con ancho distinto al encabezado y 13.588 coincidencias léxicas. Tras agrupar observaciones idénticas por archivo quedaron 278 variantes de descripción/presentación y 275 GTIN únicos. Los 278/278 registros agrupados tenían bandera EAN y pasaron checksum. |
| SIFeGA, búsqueda de registros por denominación | 16 RNPA únicos en la página 1, con titular informado en 16/16. Once denominaciones comienzan con «YOGUR NATURAL». Las otras cinco corresponden a helados, salsa, carne y barra de cereales. |
| SIFeGA, búsqueda nutricional por denominación | 16 filas crudas, 14 declaraciones distintas tras quitar dos duplicados exactos, 11 RNPA. Cuatro RNPA aparecen en ambas modalidades. En la unión de ambas primeras páginas hay 23 RNPA, 18 con denominación que comienza con «YOGUR NATURAL». La consulta exacta de Yogurísimo agrega un RNPA aparte. |
| SIFeGA, detalle | 4/5 aperturas exitosas. Las cuatro informaron empresa titular, CUIT de la empresa y RNE del establecimiento titular. Se verificó el elaborador en 0/5 intentos. Las dos páginas de resultados y los cuatro detalles accesibles carecían de un GTIN estructurado. |
| OFF por GTIN | 6/8 (75 %) fichas con nutrientes estructurados, 5/8 con ingredientes cargados, 2/8 con HTTP 404 y `product_not_found`. En 3/8 (37,5 %) estaban presentes los siete campos críticos en `nutriments`, sujetos a verificación de base y etiqueta. |
| Unión comercial ↔ regulatoria | 1/8 (12,5 %) vínculos documentados por RNPA explícito en una foto asociada al GTIN, corroborado contra SIFeGA. En 0/8 quedaron ambos identificadores legibles en la misma foto. |
| Filtro editorial 200–300 g | Revisión manual de los 8 artículos consultados, con 0 `accepted`, 3 `review` y 5 `rejected`. La muestra carece de clasificador automático y de una revisión independiente para estimar errores de clasificación o unión. |

Los candidatos de SEPA son observaciones comerciales con una mención de yogur en la descripción. Los candidatos de SIFeGA son registros regulatorios. La fase no midió el universo total de lácteos de ninguna fuente.

## SEPA / Precios Claros

El [ZIP oficial de viernes](https://datos.produccion.gob.ar/dataset/6f47ec76-d1ce-4e34-a7e1-621fe9b1d0b5/resource/91bc072a-4726-44a1-85ec-4a8467aad27e/download/sepa_viernes.zip) contenía una carpeta `2026-11-06/` con ZIP por comercio. Los tres seleccionados (47, 12 y 5) contenían `comercio.csv`, `sucursales.csv` y `productos.csv`. Este último usó 17 columnas separadas por `|`, UTF-8 con o sin BOM y encabezados con espacios de relleno en un comercio. La descripción permitió recuperar `yogur|yoghurt|iogurte` sin distinción de mayúsculas. La búsqueda también puede traer productos sabor yogur y omitir abreviaturas como `YOG.`. [Catálogo oficial y licencia CC BY 4.0](https://www.datos.gob.ar/dataset/produccion-precios-claros---base-sepa) · [Anexo técnico II](https://www.argentina.gob.ar/normativa/345335_res678-2_pdf/archivo).

| Campos observados | Interpretación para la ingesta |
| --- | --- |
| `id_producto`, `productos_ean` | Código textual. Usar como GTIN cuando la bandera es `1` y longitud y checksum son válidos. Con bandera `0`, tratarlo como código del comercio. Conservar el cero inicial de `0744430256278`. |
| `id_comercio`, `id_bandera`, `id_sucursal` | Contexto de la observación. El CSV reducido lleva la primera sucursal de cada variante y el recuento de sus filas de origen. |
| `productos_descripcion`, `productos_marca` | Texto comercial. Se observaron marcas vacías y abreviaturas. Sirve para buscar candidatos y guardar variantes. |
| `productos_cantidad_presentacion`, `productos_unidad_medida_presentacion` | Cantidad y unidad de presentación reportadas. Se observaron `00300` con `gr`, `300` con `grm` y `1 unidad` con `190gr.` en la descripción de Yogs `7790080065145`. La unidad de venta y el contenido neto requieren campos separados. |
| `productos_precio_lista`, `productos_precio_referencia`, `productos_cantidad_referencia`, `productos_unidad_medida_referencia`, `productos_precio_unitario_promo1/2`, `productos_leyenda_promo1/2` | Campos presentes y omitidos de la proyección. La unidad de precio de referencia tiene su propia semántica. |

El encabezado observado carece de categoría, RNPA, RNE, nutrientes e identidad del elaborador. Los datos provienen de comercios, de modo que una fila acredita que el comercio reportó esa presentación en esa fecha. El catálogo licencia el dataset bajo CC BY 4.0 y los términos de la web de Precios Claros distinguen los contenidos del sitio de marcas e imágenes de terceros. [Términos de Precios Claros](https://www.preciosclaros.gob.ar/terminos_y_condiciones.html).

## ANMAT / SIFeGA

La búsqueda pública devuelve XML xajax con fragmentos HTML, separados por jurisdicción. Se probó `denominacion=yogur natural` en los modos `registros` e `informacionNutricional`. El buscador nutricional depende de que la jurisdicción haya cargado la tabla y la cobertura de registros varía con la digitalización. Se comprobó el acceso público puntual. La licencia específica del sistema y sus límites de consulta automatizada siguen por confirmar. Los términos generales de Argentina.gob.ar licencian sus propios contenidos bajo CC BY 4.0 salvo excepción. [Alcance oficial](https://www.argentina.gob.ar/anmat/regulados/alimentos/sifega/busqueda-publica) · [Modalidades de búsqueda](https://www.argentina.gob.ar/node/410817) · [Términos de Argentina.gob.ar](https://www.argentina.gob.ar/terminos-y-condiciones).

| Superficie | Campos observados y procedencia |
| --- | --- |
| Listado de registros | Jurisdicción, RNPA textual, denominación, nombre de fantasía, marca, titular, estado y enlace a ficha. El formato de RNPA varió entre jurisdicciones. En Buenos Aires, la búsqueda exacta aceptó `02726720` con `codigo=2`; la consulta con `02-726720` fue marcada inválida. |
| Detalle de registro | Empresa titular y CUIT, vencimiento, establecimiento titular con RNE y razón social, rubro/categoría, marca, nombre de fantasía, denominación, comercialización, conservación y presentación. El campo `C. Neto` incluyó `750` sin unidad y `125g - 300g - 490g` en una sola celda. Las cuatro fichas accesibles carecían de tabla nutricional visible, ingredientes y GTIN. |
| Listado nutricional | Jurisdicción, RNPA, denominación, marca, nombre de fantasía, categoría, unidad y cantidad de porción, energía, carbohidratos, azúcar, proteínas, grasas totales/saturadas/trans, fibra, sodio. La celda usa coma o punto decimal y `-` para valores ausentes. Se conservaron los tokens originales y los ceros escritos. |

De 14 declaraciones distintas, 12 tenían porción en g y 2 en ml. Se recuperaron energía, carbohidratos, proteínas y sodio en 14/14, grasas totales y saturadas en 12/14, azúcares en 7/14, y trans y fibra en 5/14. La tabla carece de una columna de azúcares añadidos. Cinco de 14 tenían los siete nutrientes críticos, cuatro de ellas con base en gramos. Koukakis `065-00-009338` figura con 150 g / 199 kcal y 200 g / 266 kcal bajo el mismo RNPA. Greenwey `17-004508` declara 90 mg de sodio por 200 g, equivalente a 45 mg/100 g. Sus celdas de azúcar y trans contienen `-`. [Muestra nutricional](samples/source-audit/sifega-informacionNutricional.json).

### Vínculos industriales

El 7 de diciembre consultamos los RNPA `21-044166` y `21-130644` en ASSAl. Ambos figuraban vigentes y el listado identificó los RNE elaboradores `21-049379` y `21-067321`, respectivamente. El nombre de cada elaborador y el vínculo con la presentación se tomaron de las etiquetas de San Ignacio de 290 g y 480 g y del rótulo oficial Tregar de 140 g. [Buscador de ASSAl](https://www.assal.gov.ar/assa/FormsWeb/rnpaConsumidores/) · [San Ignacio 290 g](https://images.openfoodfacts.org/images/products/779/024/494/1209/ingredients_en.4.full.jpg) · [San Ignacio 480 g](https://images.openfoodfacts.org/images/products/779/024/494/1223/4.jpg) · [Rótulo Tregar](https://www.tregar.com.ar/wp-content/uploads/2024/01/206-Yogur-Natural-sin-Azucar.pdf#page=1).

La ficha de DIA `02737310` documenta a Lácteos Yatasto como empresa titular, a `02042392` como establecimiento titular y a DIA como marca del registro. La de Zoi `02735538` documenta a Alimentos Originales como empresa titular y al establecimiento Kay, RNE `02041823`. Una asociación registral con una marca o establecimiento acredita el rol que figura en la ficha. El texto «Elaborador» y dos RNE idénticos aparecieron en el mismo campo oculto de las cuatro fichas de empresas distintas, con evidencia insuficiente para asignarles un rol. Para Greenwey el contenedor abrió y la ficha interna devolvió 404. [Extractos de las fichas y fechas](samples/source-audit/sifega-details.json).

Yogurísimo `7791337006348` figura en SEPA como natural endulzado de 300 g. La foto nutricional asociada a ese GTIN en OFF muestra a Danone, RNPA `02-726720` y RNE `02-030.090`. SIFeGA registra `02726720` vigente, titular Danone Argentina SA, RNE titular `02030090` y contenido neto `300 g`. El cruce se documenta con la foto asociada y la consulta por RNPA. Falta observar el código de barras en esa misma evidencia. La foto declara 190 kcal y 180 mg de sodio por 200 g, consistentes con 95 kcal y 90 mg por 100 g en OFF. [Foto de etiqueta](https://images.openfoodfacts.org/images/products/779/133/700/6348/nutrition_es.12.full.jpg) · [Ficha SIFeGA](https://inal.sifega.anmat.gob.ar/RegistroRNPA.html?2a02726720).

### Prueba de caloric

Se ejecutaron `createSessionCookie`, `fetchSearchXml`, `parseSearchResponse` y `parseProductsFromHtml` en un entorno temporal con Node.js, Cheerio y tsx. En las capturas, el parser devolvió 16 registros y 16 filas nutricionales (11 RNPA). En vivo, la página 1 de registros devolvió HTTP 200, 16 filas y `totalPages=1`. Al pedir explícitamente página 2, el mismo cliente devolvió HTTP 200, 12 filas y `totalPages=3`. Un bucle que se detenga usando el primer total perdería resultados. La página 2 se usó para esta prueba y quedó fuera de los recuentos de cobertura. [caloric, commit 9958c9b](https://github.com/matixlol/caloric/tree/9958c9bd52948d92839313414d2475fdc87ceda3/backend/src/providers/anmat).

`parseNutritionFromHtml` devolvió `nutritionFound=false` en la ficha de La Casiana, consistente con el detalle visible. El extractor de detalle busca un conjunto limitado de nutrientes y el listado nutricional aporta columnas adicionales. La búsqueda, los parsers y el riesgo de paginación quedaron comprobados. Quedan por validar la extracción de códigos desde PDF y la importación del backend. No encontré una licencia declarada en el repositorio y [matixlol/super](https://github.com/matixlol/super) devolvió 404. El proyecto conserva las observaciones de la prueba y usa un extractor propio de SEPA.

## Open Food Facts

Consulté la API v3 por los ocho GTIN válidos de SEPA cuya descripción seleccionada contenía `natural` y cuya presentación estructurada estaba entre 200 y 300 en unidades escritas como g/gr/grm. El filtro solo acota el muestreo. Las respuestas JSON se guardaron con una proyección `fields` que excluye campos de colaboradores. La base tiene licencia ODbL, sus contenidos DbCL y las fotos CC BY-SA. La documentación pide identificar el cliente y limita la lectura por producto a 15 solicitudes/minuto/IP. Las consultas del piloto se espaciaron más de cuatro segundos. [API, límites y licencias](https://openfoodfacts.github.io/openfoodfacts-server/api/) · [Esquema de nutrición](https://openfoodfacts.github.io/openfoodfacts-server/dev/explain-nutrition-data/).

| Campos solicitados | Uso y límite observado |
| --- | --- |
| `code`, `product_name`, `generic_name`, `brands`, `quantity`, `product_quantity`, `product_quantity_unit` | Identidad y presentación colaborativas. El Gándara de 200 g tiene nombre vacío y el Tregar sin azúcar tiene `quantity="280"` sin unidad en ese texto. |
| `ingredients_text`, `categories_tags`, `labels_tags`, `emb_codes*`, `origins`, `countries_tags` | Evidencia complementaria. Etiquetas colaborativas, categorías y códigos de envasador requieren verificación. Un campo de sellos o advertencias vacío no permite determinar ausencia en el envase. |
| `nutrition_data_per`, `serving_size`, `serving_quantity`, `serving_quantity_unit`, `nutriments` | Conservar `*_value`, `*_unit`, `*_modifier`, `*_serving` y `*_100g` como campos de origen cuando existan. Los sufijos pueden representar cálculos y bases de volumen. Cuatro fichas marcan `100g` y dos `100ml`. Tregar endulzado marca `100ml` con porción en gramos. No hay equivalencia automática. En Yogurísimo, `sodium_100g=0.09` corresponde a 90 mg/100 g. |
| `rev`, `last_modified_t`, `image_*_url` | Revisión y fecha de edición de OFF, más enlaces de las fotos asociadas. La fecha de edición no fecha el envase fotografiado. |

En las seis fichas recuperadas estaban presentes las claves `*_100g` de energía, carbohidratos, azúcares totales, añadidos, proteínas, grasas, saturadas y sodio. Trans aparecía en 3/6 y fibra en 4/6. Tres tablas tenían los siete campos críticos y base marcada `100g`. Esta es una medida de presencia de campos, con independencia de su exactitud.

| GTIN | Revisión editorial del filtro estricto |
| --- | --- |
| `0744430256278` | `review`. Yogurade declara 210 g en cantidad y porción de 210 ml. Verificar la presentación y la denominación de la fórmula. |
| `7791337006348` | `rejected`. Yogurísimo endulzado, corroborado en la etiqueta y el registro. |
| `7791337007208` | `rejected`. Ser declara edulcorante y aroma en los ingredientes cargados en OFF. |
| `7793913013986` | `rejected`. Tregar endulzado, con sellos de exceso en azúcares y en grasas saturadas observados en el frente. |
| `7793913013993` | `review`. Tregar sin azúcar agregada, con almidón y gelatina. OFF informa sodio cero y la foto de tabla declara 116 mg/140 g. La tabla equipara 140 g a un pote y el frente declara 280 g. Hace falta una etiqueta inequívoca de la presentación. |
| `7798335288271` | `rejected`. Gándara informa aromatizante natural. Trans y fibra faltan en el JSON y se leen como cero en la foto de tabla. |
| `7798335288455` | `rejected` para este filtro con evidencia comercial. La descripción de SEPA indica con azúcar y OFF devuelve 404. |
| `7798335288462` | `review`. Gándara de 300 g rotulado «S/AZUCAR» en SEPA. OFF devuelve 404 y falta corroborar la composición. |

El art. 576.9.1 del capítulo VIII admite la denominación Yogur o Yogur Natural para la elaboración exclusivamente con ingredientes lácteos. La cláusula para ciertos descremados con almidones o estabilizantes contempla una denominación diferenciada. El criterio del piloto mantiene esos casos en revisión y usa denominación legal e ingredientes cuando están disponibles. La Resolución Conjunta 3/2026 modificó el art. 577 tris sobre tratamiento térmico posterior a la fermentación. [Capítulo VIII del CAA](https://www.argentina.gob.ar/sites/default/files/capitulo_viii_lacteosactualiz_2025-10.pdf) · [Resolución Conjunta 3/2026](https://www.argentina.gob.ar/normativa/nacional/norma-431992/texto).

## Ajustes mínimos propuestos al modelo

1. **Fuente y observación.** Añadir localizador del dato (ZIP interno y fila, campo JSON o sección HTML), fecha propia de la fuente y fecha de recuperación. Mantener los valores originales, hash y licencia por proveedor. Permitir observaciones contradictorias y reimportar el mismo artefacto idempotentemente.
2. **Presentación.** Guardar GTIN como texto validado y conservar el código SEPA con su bandera. Permitir `unit_count=NULL` hasta confirmación. Mantener contenido neto estructurado, texto original y estado de revisión. Para RNPA, permitir varias presentaciones observadas con evidencia propia.
3. **Nutrición.** Permitir declaraciones vinculadas solo al RNPA hasta que se verifique la presentación comercial. Identificar una declaración por fuente, registro, base, contenido y versión observada. Conservar nutrientes originales y derivados con unidad, calificador y procedencia. Bloquear conversiones entre masa y volumen y separar cero declarado, guion y campo ausente. Una foto con base confirmada en g permite normalizar con precisión interna.
4. **Relaciones.** Añadir el rol `REGISTERED_WITH_FACILITY` para el establecimiento titular de un RNPA. Conservar `REGISTERED_BY` para empresa titular y reservar `MANUFACTURED_AT`, `OPERATED_BY` y `OWNS_BRAND` para evidencia explícita de cada rol. El vínculo GTIN↔RNPA necesita método, fuente, fecha y estado de revisión, incluida la distinción entre foto asociada y ambos códigos observados juntos.
5. **Clasificación.** Versionar el criterio y la evidencia, incluyendo la denominación legal y la composición. Registrar conflictos entre fotos, ficha colaborativa y observación comercial. Mantener ingredientes, sellos observados y declaraciones comerciales con fecha y fuente propia.

## Reproducción y archivos

- **SEPA.** El enlace de viernes rota. Con el ZIP del 6 de noviembre y el SHA-256 del manifiesto, se reproduce la extracción con `python scripts/sample_sepa.py RUTA_AL_ZIP RUTA_DE_SALIDA`. El proyecto conserva el recorte y los hashes del original. [Proyección CSV](samples/source-audit/sepa-yogur.csv) · [Manifiesto del ZIP y sus miembros](samples/source-audit/sepa-scan.json).
- **SIFeGA.** [Búsqueda de registros](samples/source-audit/sifega-registros.json), [búsqueda nutricional](samples/source-audit/sifega-informacionNutricional.json) y [detalle](samples/source-audit/sifega-details.json). Se preservaron los textos de las celdas, con espacios exteriores recortados, las consultas, los enlaces y hashes de la respuesta. Se omitieron domicilios y nombres de personas físicas. Para repetir la consulta, abrir el [buscador público](https://inal.sifega.anmat.gob.ar/consultadealimentos/) y buscar la denominación «yogur natural» en cada modalidad.
- **OFF.** [Manifiesto de solicitudes](samples/source-audit/off-requests.json) y [respuestas JSON por GTIN](samples/source-audit/off/). Cada URL del manifiesto reproduce la proyección solicitada. Los [extractos de etiquetas](samples/source-audit/label-review.json) guardan enlaces, hashes y transcripción de los campos revisados. Los JSON retienen la revisión observada y el manifiesto registra el momento de consulta.
