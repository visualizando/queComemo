"""Actualiza la selección argentina de Open Food Facts para el comparador."""

import html
import json
import math
import re
import unicodedata
from datetime import datetime
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError


ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / "data" / "open-food-facts.json"
SEARCH = "https://search.openfoodfacts.org/search"
CHEESE_QUERY = (
    'categories:"en:cream-cheeses" OR "queso crema" OR "queso untable" '
    'OR crematto OR casancrem OR mendicrim OR finlandia'
)
QUERIES = {
    "yogures-todos": 'categories:"en:yogurts"',
    "quesos-crema": CHEESE_QUERY,
    "cereales": 'categories:"en:breakfast-cereals"',
    "galletitas": 'categories:"en:biscuits"',
    "alfajores": 'categories:"en:alfajores"',
    "mayonesas": 'categories:"en:mayonnaises"',
}
FIELDS = (
    "code,brands,countries,product_name_es,product_name,quantity,product_quantity,"
    "product_quantity_unit,serving_quantity,serving_quantity_unit,nutriments,selected_images"
)
# El índice de búsqueda expone estos nutrientes. El sodio viene en gramos.
NUTRIENTS = {
    "proteinas_g": ("proteins", 1, 100),
    "azucares_totales_g": ("sugars", 1, 100),
    "sodio_mg": ("sodium", 1000, 3000),
    "grasas_saturadas_g": ("saturated-fat", 1, 100),
    "grasas_totales_g": ("fat", 1, 100),
    "energia_kcal": ("energy-kcal", 1, 900),
    "carbohidratos_g": ("carbohydrates", 1, 100),
    "fibra_g": ("fiber", 1, 100),
}
SODIUM_LIMITS = {"yogures-todos": 400, "quesos-crema": 1500}
# La ficha Finlandia Light de 200 g tiene una unidad incompatible con la tabla de La Serenísima.
SODIUM_TO_REVIEW = {"7790742161802"}
UNTABLE = re.compile(r"\b(?:queso (?:crema|untable)|casanm?crem|crematto|finlandia|mendicrim)\b")
OTHER_PRODUCT = re.compile(r"\b(?:sabor(?: a)? queso crema|lays|cheetos|galletas?|galletitas?|cheesecake|cheese cake|cremon)\b")


def clean(value):
    return " ".join(html.unescape(value or "").split())


def normalized(value):
    return unicodedata.normalize("NFKD", value.casefold()).encode("ascii", "ignore").decode()


def valid_gtin(code):
    if not re.fullmatch(r"[0-9]{8}|[0-9]{12,14}", code):
        return False
    return sum(int(digit) * (1 if index % 2 == 0 else 3) for index, digit in enumerate(reversed(code))) % 10 == 0


def search(query):
    page = 1
    while True:
        params = urlencode({
            "q": f'countries:"en:argentina" AND ({query})',
            "langs": "es", "fields": FIELDS, "page_size": 750, "page": page,
        })
        request = Request(f"{SEARCH}?{params}", headers={
            "User-Agent": "QueComemo/1.0 (https://github.com/visualizando/queComemo)",
        })
        with urlopen(request, timeout=45) as response:
            result = json.load(response)
        if result.get("errors") or result["timed_out"] or not result["is_count_exact"]:
            raise RuntimeError(f"Respuesta incompleta de Open Food Facts para {query}")
        yield from result["hits"]
        if page >= result["page_count"]:
            break
        page += 1


def weight(row, key):
    amount = row.get(key)
    return amount if row.get(f"{key}_unit") == "g" and amount and amount > 0 else None


def product_from(row, group):
    code = row.get("code", "")
    name = clean(row.get("product_name_es") or row.get("product_name"))
    brands = [clean(brand.removeprefix("xx:")) for brand in row.get("brands") or []]
    brand = next((brand for brand in brands if brand), None)
    photos = (row.get("selected_images") or {}).get("nutrition")
    if not (valid_gtin(code) and re.search(r"[a-z]", normalized(name)) and brand and photos):
        return None
    if "en:argentina" not in (row.get("countries") or []):
        return None
    if group == "quesos-crema":
        description = normalized(f"{name} {brand}")
        if not UNTABLE.search(description) or OTHER_PRODUCT.search(description):
            return None

    units = {row.get("product_quantity_unit"), row.get("serving_quantity_unit")} - {None, ""}
    quantity = clean(row.get("quantity"))
    if units != {"g"} or re.search(r"\d\s*(?:ml|cl|l|litros?)\b", quantity.casefold()):
        return None
    values = row.get("nutriments") or {}
    nutrition = {}
    for key, (off_key, factor, upper) in NUTRIENTS.items():
        amount = values.get(f"{off_key}_100g")
        if isinstance(amount, (int, float)) and math.isfinite(amount) and 0 <= amount * factor <= upper:
            nutrition[key] = round(amount * factor, 5)
    if code in SODIUM_TO_REVIEW or nutrition.get("sodio_mg", 0) > SODIUM_LIMITS.get(group, 3000):
        nutrition.pop("sodio_mg", None)
    for part, total in (("azucares_totales_g", "carbohidratos_g"), ("grasas_saturadas_g", "grasas_totales_g")):
        if part in nutrition and total in nutrition and nutrition[part] > nutrition[total] + 1:
            del nutrition[part]
    macro_energy = sum(nutrition.get(key, 0) * factor for key, factor in (
        ("proteinas_g", 4), ("carbohidratos_g", 4), ("grasas_totales_g", 9),
    ))
    if nutrition.get("energia_kcal", math.inf) + 15 < macro_energy * 0.7:
        del nutrition["energia_kcal"]
    if len(nutrition) < 4 or not any(nutrition.values()):
        return None
    return {
        "id": f"off-{code}", "gtin": code, "marca": brand, "variante": name,
        "envase_g": weight(row, "product_quantity"), "porcion_g": weight(row, "serving_quantity"),
        "por_100g": nutrition,
    }


def main():
    groups = {}
    for group, query in QUERIES.items():
        rows = list(search(query))
        products = {}
        for row in rows:
            product = product_from(row, group)
            if product:
                products[product["gtin"].zfill(14)] = product
        if not products:
            raise RuntimeError(f"La importación no devolvió productos para {group}")
        print(f"{group}: {len(products)} de {len(rows)} fichas")
        groups[group] = sorted(products.values(), key=lambda item: (
            normalized(item["marca"]), normalized(item["variante"]), item["envase_g"] or 0, item["gtin"],
        ))
    try:
        today = datetime.now(ZoneInfo("America/Argentina/Buenos_Aires")).date()
    except ZoneInfoNotFoundError:
        # La hora local se usa cuando el sistema carece de la base IANA.
        today = datetime.now().date()
    lines = ["{", f'  "consultado_el": "{today}",', '  "categorias": {']
    for index, (group, products) in enumerate(groups.items()):
        lines.append(f'    "{group}": [')
        lines.append(",\n".join(f"      {json.dumps(product, ensure_ascii=False)}" for product in products))
        lines.append("    ]" + ("," if index + 1 < len(groups) else ""))
    lines.extend(["  }", "}", ""])
    DEST.write_text("\n".join(lines), encoding="utf-8")


if __name__ == "__main__":
    main()
