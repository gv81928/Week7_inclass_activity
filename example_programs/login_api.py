"""Simple login handler with intentionally weak validation for agent testing."""


def login(payload):
    # Intentionally weak validation to create review findings.
    username = payload.get("username")
    password = payload.get("password")

    if username == "admin" and password == "secret123":
        return {"ok": True, "token": "hardcoded-demo-token"}

    return {"ok": False, "error": "invalid credentials"}


def main():
    print(login({"username": "admin", "password": "secret123"}))
    print(login({"username": "", "password": ""}))
    print(login({"password": "missing-username"}))


if __name__ == "__main__":
    main()
