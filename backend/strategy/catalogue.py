import json
from pathlib import Path

from storefront.models import Listing

DATA = Path(__file__).parent / "data"


def json_data(name):
    with (DATA / (name + ".json")).open(encoding="utf-8") as stream:
        return json.load(stream)


def catalogue():
    snapshot = json_data("catalogue")
    templates = {product["id"]: product for product in snapshot["products"]}
    products = dict(templates)
    for listing in Listing.objects.all():
        if not listing.published:
            products.pop(listing.slug, None)
        elif listing.template in templates:
            products[listing.slug] = dict(
                templates[listing.template], id=listing.slug, slug=listing.slug,
                name=listing.name, price=listing.price, description=listing.description,
            )
    return list(products.values()), snapshot["promotion"]

