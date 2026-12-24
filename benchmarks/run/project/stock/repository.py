import sqlite3


class StockRepository:
    def __init__(self, path: str):
        self.db = sqlite3.connect(path)
        self.db.execute("CREATE TABLE IF NOT EXISTS items (name TEXT PRIMARY KEY, quantity INTEGER NOT NULL)")

    def quantity(self, name: str) -> int:
        row = self.db.execute("SELECT quantity FROM items WHERE name = ?", (name,)).fetchone()
        return row[0] if row else 0

    def set_quantity(self, name: str, quantity: int) -> None:
        with self.db:
            self.db.execute("INSERT INTO items VALUES (?, ?) ON CONFLICT (name) DO UPDATE SET quantity = excluded.quantity", (name, quantity))
