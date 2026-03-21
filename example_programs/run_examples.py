"""Runner for all example programs."""

from file_loader import main as file_loader_main
from login_api import main as login_main
from order_pricing import main as pricing_main


def main():
    print("=== login_api ===")
    login_main()

    print("\n=== order_pricing ===")
    pricing_main()

    print("\n=== file_loader ===")
    file_loader_main()


if __name__ == "__main__":
    main()
