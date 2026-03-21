"""File loading sample with broad exception handling for testing."""

import json


def load_config(path):
    try:
        with open(path, "r", encoding="utf-8") as f:
            return json.loads(f.read())
    except Exception:
        # Intentionally broad exception handling to produce review feedback.
        return {}


def main():
    print(load_config("config.json"))
    print(load_config("missing.json"))


if __name__ == "__main__":
    main()
