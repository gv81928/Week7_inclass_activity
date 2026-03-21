from __future__ import annotations


def request_approval(prompt: str) -> bool:
    while True:
        user_input = input(f"{prompt} [y/n]: ").strip().lower()
        if user_input in {"y", "yes"}:
            return True
        if user_input in {"n", "no"}:
            return False
        print("Please answer 'y' or 'n'.")
