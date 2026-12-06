"""Exporta el catálogo del piloto para usarlo desde un navegador sin servidor."""

import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
source = ROOT / "data" / "piloto-yogures.json"
target = ROOT / "site" / "dist" / "catalogo.js"
catalog = json.loads(source.read_text(encoding="utf-8"))
target.write_text(
    "// Generado por scripts/preparar_interfaz.py desde data/piloto-yogures.json.\n"
    f"window.QUE_COMEMOS = {json.dumps(catalog, ensure_ascii=False, indent=2)};\n",
    encoding="utf-8",
)
