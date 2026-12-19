from storefront.catalogue import catalogue_snapshot
from storefront.models import Listing


def catalogue():
    snapshot = catalogue_snapshot()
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

