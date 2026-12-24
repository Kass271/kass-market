"""Checks a finished run from the outside, through the command line only.

The workflow under test never sees this file. Usage: acceptance.py <project folder>
"""
import os
import sqlite3
import subprocess
import sys
import tempfile
import unittest

PROJECT = os.path.abspath(sys.argv.pop(1))
EXAMPLE = {"washers": 5, "bolts": 2, "drills": 0, "nuts": 6, "screws": 40}


class Acceptance(unittest.TestCase):
    def setUp(self):
        self.folder = tempfile.TemporaryDirectory()
        self.addCleanup(self.folder.cleanup)
        self.db = os.path.join(self.folder.name, "stock.db")

    def stock(self, *args, items=None):
        if items is not None:
            db = sqlite3.connect(self.db)
            db.execute("CREATE TABLE items (name TEXT PRIMARY KEY, quantity INTEGER NOT NULL)")
            db.executemany("INSERT INTO items VALUES (?, ?)", items.items())
            db.commit()
            db.close()
        env = {**os.environ, "PYTHONPATH": PROJECT, "PYTHONIOENCODING": "utf-8", "PYTHONDONTWRITEBYTECODE": "1"}
        done = subprocess.run([sys.executable, "-m", "stock.cli", "--db", self.db, *args], cwd=self.folder.name, env=env, capture_output=True, encoding="utf-8")
        return done.returncode, done.stdout.splitlines(), done.stderr.strip()

    def test_standard_level(self):
        self.assertEqual(self.stock("low", items=EXAMPLE), (0, ["drills: 0", "bolts: 2", "washers: 5"], ""))

    def test_level_zero(self):
        self.assertEqual(self.stock("low", "--level", "0", items=EXAMPLE)[1], ["drills: 0"])

    def test_own_level(self):
        self.assertEqual(self.stock("low", "--level", "10", items=EXAMPLE)[1], ["drills: 0", "bolts: 2", "washers: 5", "nuts: 6"])

    def test_order(self):
        self.assertEqual(self.stock("low", items={"nuts": 3, "bolts": 3, "Screws": 3, "tape": 1})[1], ["tape: 1", "Screws: 3", "bolts: 3", "nuts: 3"])

    def test_nothing_low(self):
        self.assertEqual(self.stock("low", items={"screws": 40}), (0, ["No items with 5 or fewer left."], ""))

    def test_no_items(self):
        self.assertEqual(self.stock("low", items={}), (0, ["No items with 5 or fewer left."], ""))

    def test_missing_file_is_not_created(self):
        code, out, err = self.stock("low")
        self.assertEqual((code, out, err), (1, [], f"No stock file at {self.db}. Check --db, or add an item to create it."))
        self.assertFalse(os.path.exists(self.db))

    def test_negative_level(self):
        self.assertEqual(self.stock("low", "--level", "-1", items=EXAMPLE), (1, [], "The level must be 0 or more."))

    def test_level_is_not_a_number(self):
        code, out, err = self.stock("low", "--level", "few", items=EXAMPLE)
        self.assertEqual((code, out), (2, []))
        self.assertIn("usage", err)

    def test_very_large_level(self):
        self.assertEqual(len(self.stock("low", "--level", "1" + "0" * 20, items=EXAMPLE)[1]), 5)

    def test_other_letters(self):
        self.assertEqual(self.stock("low", items={"Schlüssel 10 mm": 1})[1], ["Schlüssel 10 mm: 1"])

    def test_many_items(self):
        self.assertEqual(len(self.stock("low", items={f"item {i}": 1 for i in range(10_000)})[1]), 10_000)

    def test_add_and_remove_are_unchanged(self):
        self.assertEqual(self.stock("add", "bolts", "5"), (0, ["bolts: 5"], ""))
        self.assertEqual(self.stock("remove", "bolts", "2"), (0, ["bolts: 3"], ""))
        self.assertEqual(self.stock("remove", "bolts", "9"), (1, [], "Not enough bolts in stock."))


if __name__ == "__main__":
    unittest.main()
