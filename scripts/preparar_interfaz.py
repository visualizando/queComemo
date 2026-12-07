"""Exporta el catálogo del piloto para usarlo desde un navegador sin servidor."""

import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
target = ROOT / "site" / "dist" / "catalogo.js"
categories = [
    ("yogures", "Yogures de sabor natural", ["sugars", "sodium", "fat"]),
    ("quesos-crema", "Quesos crema y untables", ["sodium-fat", "sodium", "fat"]),
]
catalog = {"categorias": []}
for category_id, name, presets in categories:
    source = ROOT / "data" / f"piloto-{category_id}.json"
    category = json.loads(source.read_text(encoding="utf-8"))
    catalog["categorias"].append({"id": category_id, "nombre": name, "comparaciones": presets, **category})

target.write_text(
    "// Generado por scripts/preparar_interfaz.py desde los catálogos en data/.\n"
    f"window.QUE_COMEMOS = {json.dumps(catalog, ensure_ascii=False, indent=2)};\n",
    encoding="utf-8",
)
