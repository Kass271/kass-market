from .rules import StockError, check_quantity


class StockService:
    def __init__(self, repository):
        self.repository = repository

    def add(self, name: str, quantity: int) -> int:
        total = self.repository.quantity(name) + check_quantity(quantity)
        self.repository.set_quantity(name, total)
        return total

    def remove(self, name: str, quantity: int) -> int:
        rest = self.repository.quantity(name) - check_quantity(quantity)
        if rest < 0:
            raise StockError(f"Not enough {name} in stock.")
        self.repository.set_quantity(name, rest)
        return rest
