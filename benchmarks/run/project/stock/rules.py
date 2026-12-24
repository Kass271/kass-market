class StockError(Exception):
    """A problem the user can fix."""


def check_quantity(quantity: int) -> int:
    if quantity <= 0:
        raise StockError("The quantity must be at least 1.")
    return quantity
