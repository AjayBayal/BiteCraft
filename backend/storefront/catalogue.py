import json
from pathlib import Path

CATALOGUE = Path(__file__).parent / "data" / "catalogue.json"


def catalogue_snapshot():
    with CATALOGUE.open(encoding="utf-8") as stream:
        return json.load(stream)
