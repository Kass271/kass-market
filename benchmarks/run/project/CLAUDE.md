# Stock keeper
A small command-line tool that tracks stock in SQLite. Python 3 standard library only, no packages.

- Tests: `python3 -m unittest discover -s tests`
- `stock/rules.py` pure rules · `stock/service.py` use cases · `stock/repository.py` all SQL · `stock/cli.py` commands and printing
- Error messages for the user are raised as `StockError` and printed by `cli.main` with exit code 1.
