"""Genera la comparación Markdown de los yogures del piloto."""

import argparse
import json
from decimal import ROUND_HALF_UP, Decimal
from pathlib import Path


DATA = Path(__file__).resolve().parents[1] / "data" / "piloto-yogures.json"
NUTRIENTES = (
    ("energia_kcal", "Energía (kcal)"),
    ("carbohidratos_g", "Carbohidratos (g)"),
    ("azucares_totales_g", "Azúcares totales (g)"),
    ("azucares_anadidos_g", "Azúcares añadidos (g)"),
    ("proteinas_g", "Proteínas (g)"),
    ("grasas_totales_g", "Grasas totales (g)"),
    ("grasas_saturadas_g", "Grasas saturadas (g)"),
    ("grasas_trans_g", "Grasas trans (g)"),
    ("fibra_g", "Fibra (g)"),
    ("sodio_mg", "Sodio (mg)"),
)
BASES = {"100g": "Por 100 g", "porcion": "Por porción declarada", "envase": "Por envase"}


def valor_mostrado(producto, nutriente, base):
    original = producto["por_porcion"].get(nutriente)
    if original is None:
        return "—"
    if base == "porcion":
        return original.replace(".", ",")
    gramos = 100 if base == "100g" else producto["envase_g"]
    valor = Decimal(original.replace(",", ".")) * gramos / producto["porcion_g"]
    redondeado = valor.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    return format(redondeado, "f").rstrip("0").rstrip(".").replace(".", ",")


def informe(productos, base, fecha):
    lineas = [
        "# Piloto · Yogures de sabor natural",
        "",
        f"Fuentes consultadas el {fecha}. Cada columna corresponde a una presentación concreta. "
        "La prueba incluye potes de distintos tamaños y variantes con distinto tenor graso y formulación.",
        "",
        f"## {BASES[base]}",
        "",
        "| Dato | " + " | ".join(p["marca"] for p in productos) + " |",
        "| --- |" + " ---: |" * len(productos),
    ]
    for campo, titulo in (("envase_g", "Envase"), ("porcion_g", "Porción declarada")):
        lineas.append(f"| {titulo} | " + " | ".join(f"{p[campo]} g" for p in productos) + " |")
    for codigo, titulo in NUTRIENTES:
        celdas = [valor_mostrado(p, codigo, base) for p in productos]
        lineas.append(f"| {titulo} | " + " | ".join(celdas) + " |")

    lineas.extend([
        "",
        "— indica dato ausente en la tabla usada. El cero conserva el valor informado. "
        "Las cifras por 100 g y por envase se calculan desde la porción y se redondean al mostrar.",
        "",
        "## Presentaciones y fuentes",
        "",
    ])
    for producto in productos:
        fuente = producto["fuente"]
        conflicto = producto.get("observacion_en_conflicto")
        texto = (
            f"- **{producto['marca']}** · {producto['variante']}, {producto['envase_g']} g. "
            f"{producto['nota']}"
        )
        if conflicto:
            texto += f" {conflicto['nota']}"
        texto += f" [{fuente['tipo']}]({fuente['url']})."
        if "identidad_url" in producto:
            texto += f" [Presentación comercial]({producto['identidad_url']})."
        if conflicto:
            texto += f" [{conflicto['fuente']}]({conflicto['url']})."
        lineas.append(texto)
    lineas.extend([
        "",
        "## Probar otra comparación",
        "",
        "Desde la carpeta del proyecto, ejecutá `python scripts/comparar_yogures.py` "
        "para comparar las cinco marcas. Pasá de dos a cinco nombres para elegir columnas.",
        "",
        "```powershell",
        "python scripts/comparar_yogures.py tregar milkaut --base porcion",
        "python scripts/comparar_yogures.py ilolay beaudroit yogurisimo --base envase",
        "```",
    ])
    return "\n".join(lineas) + "\n"


def main():
    datos = json.loads(DATA.read_text(encoding="utf-8"))
    por_id = {producto["id"]: producto for producto in datos["productos"]}
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("marcas", nargs="*", help="IDs disponibles: " + ", ".join(por_id))
    parser.add_argument("--base", choices=BASES, default="100g")
    parser.add_argument("--salida", type=Path, help="Ruta del informe Markdown")
    args = parser.parse_args()

    marcas = args.marcas or list(por_id)
    if not 2 <= len(marcas) <= 5 or len(set(marcas)) != len(marcas):
        parser.error("Elegí entre dos y cinco marcas distintas.")
    desconocidas = [marca for marca in marcas if marca not in por_id]
    if desconocidas:
        parser.error("Marcas desconocidas: " + ", ".join(desconocidas))

    resultado = informe([por_id[marca] for marca in marcas], args.base, datos["consultado_el"])
    if args.salida:
        args.salida.write_text(resultado, encoding="utf-8")
    else:
        print(resultado, end="")


if __name__ == "__main__":
    main()
