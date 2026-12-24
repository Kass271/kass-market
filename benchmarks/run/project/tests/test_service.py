import unittest

from stock.repository import StockRepository
from stock.rules import StockError
from stock.service import StockService


class StockServiceTest(unittest.TestCase):
    def setUp(self):
        self.service = StockService(StockRepository(":memory:"))

    def test_add_and_remove(self):
        self.service.add("bolts", 5)
        # Removing keeps the rest.
        self.assertEqual(self.service.remove("bolts", 2), 3)

    def test_cannot_go_below_zero(self):
        # Stock is never negative.
        with self.assertRaises(StockError):
            self.service.remove("bolts", 1)
