"""Extract a bounded yogurt audit from the 2026-11-06 SEPA archive."""

import argparse
import csv
import hashlib
import io
import json
import re
import zipfile
from pathlib import Path


MEMBERS = (
    "sepa_1_comercio-sepa-47_2026-11-06_09-05-10.zip",
    "sepa_1_comercio-sepa-12_2026-11-06_09-05-10.zip",
    "sepa_2_comercio-sepa-5_2026-11-06_01-05-07.zip",
)
FIELDS = (
    "id_comercio",
    "id_bandera",
    "id_sucursal",
    "id_producto",
    "productos_ean",
    "productos_descripcion",
    "productos_cantidad_presentacion",
    "productos_unidad_medida_presentacion",
    "productos_marca",
)


def valid_gtin(code):
    if not re.fullmatch(r"(?:[0-9]{8}|[0-9]{12,14})", code):
        return False
    return sum(int(digit) * (1 if i % 2 == 0 else 3)
               for i, digit in enumerate(reversed(code))) % 10 == 0


def sample(archive):
    observations = {}
    scan = []
    with zipfile.ZipFile(archive) as outer:
        for member in MEMBERS:
            entry = f"2026-11-06/{member}"
            payload = outer.read(entry)
            with zipfile.ZipFile(io.BytesIO(payload)) as inner:
                with inner.open("productos.csv") as raw:
                    data = io.TextIOWrapper(raw, encoding="utf-8-sig", newline="")
                    header = data.readline().rstrip().split("|")
                    positions = {key: header.index(key) for key in FIELDS}
                    records = csv.reader(data, delimiter="|")
                    total = matches = malformed = 0
                    for row in records:
                        total += 1
                        if len(row) != len(header):
                            malformed += 1
                            continue
                        fields = {key: row[i] for key, i in positions.items()}
                        if not re.search(r"yogur|yoghurt|iogurte", fields["productos_descripcion"], re.I):
                            continue
                        matches += 1
                        code = fields["id_producto"].strip()
                        is_ean = fields["productos_ean"].strip() == "1"
                        gtin = code if is_ean and valid_gtin(code) else ""
                        key = (member, *(fields[field] for field in FIELDS[3:]))
                        observations.setdefault(key, {
                            "member": entry,
                            "csv_line": records.line_num + 1,
                            **fields,
                            "gtin_validated": gtin,
                            "matching_rows": 0,
                        })["matching_rows"] += 1
            scan.append({"member": entry, "sha256": hashlib.sha256(payload).hexdigest(),
                         "header": header, "rows": total, "lexical_matches": matches,
                         "malformed_rows": malformed})
    return list(observations.values()), scan


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    rows, scan = sample(args.archive)
    args.output.mkdir(parents=True, exist_ok=True)
    with args.archive.open("rb") as raw:
        digest = hashlib.file_digest(raw, "sha256").hexdigest()
    with (args.output / "sepa-yogur.csv").open("w", encoding="utf-8", newline="") as output:
        writer = csv.DictWriter(output, ("member", "csv_line", *FIELDS, "gtin_validated", "matching_rows"))
        writer.writeheader()
        writer.writerows(rows)
    report = {"archive_sha256": digest, "members": scan}
    (args.output / "sepa-scan.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
