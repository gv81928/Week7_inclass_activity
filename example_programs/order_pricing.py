"""Order pricing sample with duplicated logic for refactor testing."""


def compute_cart_total(items, customer_type):
    total = 0.0
    for item in items:
        subtotal = item["price"] * item["qty"]
        if customer_type == "vip":
            subtotal = subtotal * 0.90
        elif customer_type == "employee":
            subtotal = subtotal * 0.80
        total += subtotal

    if total > 100:
        total -= 5

    return round(total, 2)


def compute_invoice_total(lines, customer_type):
    total = 0.0
    for line in lines:
        subtotal = line["price"] * line["qty"]
        if customer_type == "vip":
            subtotal = subtotal * 0.90
        elif customer_type == "employee":
            subtotal = subtotal * 0.80
        total += subtotal

    if total > 100:
        total -= 5

    return round(total, 2)


def main():
    cart = [{"price": 20.0, "qty": 2}, {"price": 50.0, "qty": 1}]
    invoice = [{"price": 10.0, "qty": 4}, {"price": 30.0, "qty": 2}]

    print("cart total:", compute_cart_total(cart, "vip"))
    print("invoice total:", compute_invoice_total(invoice, "employee"))


if __name__ == "__main__":
    main()
