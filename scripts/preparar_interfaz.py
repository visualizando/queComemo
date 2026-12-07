"""Exporta el catálogo del piloto para usarlo desde un navegador sin servidor."""

import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
target = ROOT / "site" / "dist" / "catalogo.js"
categories = [
    ("yogures", "Yogures de sabor natural", ["sugars", "sodium", "fat"]),
    ("yogures-todos", "Yogures · todos los sabores", ["sugars", "sodium", "fat"]),
    ("quesos-crema", "Quesos crema y untables", ["sodium-fat", "sodium", "fat"]),
    ("cereales", "Cereales para desayuno", ["sugars-fiber", "sugars", "sodium"]),
    ("galletitas", "Galletitas", ["sugars-fat", "sodium-fat", "sugars-fiber"]),
    ("alfajores", "Alfajores", ["sugars-fat", "sugars", "fat"]),
    ("mayonesas", "Mayonesas", ["sodium-fat", "sodium", "fat"]),
]
off = json.loads((ROOT / "data" / "open-food-facts.json").read_text(encoding="utf-8"))
links_by_gtin = json.loads((ROOT / "data" / "vinculos-industriales.json").read_text(encoding="utf-8"))
links_by_gtin = {code.zfill(14): links for code, links in links_by_gtin.items()}
catalog = {"categorias": [], "off_consultado_el": off["consultado_el"]}
for category_id, name, presets in categories:
    pilot_id = "yogures" if category_id == "yogures-todos" else category_id
    source = ROOT / "data" / f"piloto-{pilot_id}.json"
    pilot = json.loads(source.read_text(encoding="utf-8")) if source.exists() else {"productos": []}
    original_codes = {p["gtin"].zfill(14) for p in pilot["productos"] if p.get("gtin")}
    imported = [p for p in off["categorias"].get(category_id, []) if p["gtin"].zfill(14) not in original_codes]
    products = pilot["productos"] + imported
    for product in products:
        links = links_by_gtin.get((product.get("gtin") or "").zfill(14))
        if links:
            product["vinculos_industriales"] = product.get("vinculos_industriales", []) + links
    catalog["categorias"].append({
        "id": category_id, "nombre": name, "comparaciones": presets,
        "productos": products, "piloto_consultado_el": pilot.get("consultado_el"),
    })

groups = catalog.pop("categorias")
lines = [
    "// Generado por scripts/preparar_interfaz.py desde los catálogos en data/.",
    f"window.QUE_COMEMOS = {{\"off_consultado_el\": {json.dumps(catalog['off_consultado_el'])}, \"categorias\": [",
]
for index, group in enumerate(groups):
    products = group.pop("productos")
    lines.append(f"  {json.dumps(group, ensure_ascii=False)[:-1]}, \"productos\": [")
    lines.append(",\n".join(f"    {json.dumps(product, ensure_ascii=False)}" for product in products))
    lines.append("  ]}" + ("," if index + 1 < len(groups) else ""))
lines.extend(["]};", ""])
target.write_text("\n".join(lines), encoding="utf-8")
