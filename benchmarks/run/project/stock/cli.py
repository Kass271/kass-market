import argparse
import sys

from .repository import StockRepository
from .rules import StockError
from .service import StockService


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(prog="stock")
    parser.add_argument("--db", default="stock.db")
    commands = parser.add_subparsers(dest="command", required=True)
    for name in ("add", "remove"):
        command = commands.add_parser(name)
        command.add_argument("item")
        command.add_argument("quantity", type=int)
    args = parser.parse_args(argv)
    service = StockService(StockRepository(args.db))
    try:
        print(f"{args.item}: {getattr(service, args.command)(args.item, args.quantity)}")
    except StockError as error:
        print(error, file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
