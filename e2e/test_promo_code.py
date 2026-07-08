"""
E2E test for the 100 % promotion code ("ENVER") through the real Stripe
Checkout (test mode). Verifies that a valid code sets the total to 0 €, the
0 € order completes, and the report unlocks (payment_status
'no_payment_required' must be accepted by verifySession).

Prerequisite: a *test* key (sk_test_...) in .env AND a test-mode promotion code
"ENVER" (100 %) on that account. Skips if no key is present.

Run:
  python3 ~/.claude/skills/webapp-testing/scripts/with_server.py \
    --server "npm run dev" --port 5173 -- python3 e2e/test_promo_code.py
"""
import os
import re
import sys

from playwright.sync_api import sync_playwright

BASE = "http://localhost:5173"
FIXTURE = os.path.join(os.path.dirname(__file__), "fixtures", "abrechnung-2024.pdf")
PROMO = "NINJA"

failures = []


def check(name: str, ok: bool) -> None:
    print(f"{'PASS' if ok else 'FAIL'}: {name}")
    if not ok:
        failures.append(name)


def load_key() -> str | None:
    key = os.environ.get("STRIPE_SECRET_KEY")
    if key:
        return key
    env_path = os.path.join(os.path.dirname(__file__), "..", ".env")
    if os.path.exists(env_path):
        with open(env_path) as f:
            for line in f:
                m = re.match(r"^STRIPE_SECRET_KEY=(.+)$", line.strip())
                if m:
                    return m.group(1).strip()
    return None


def apply_promo(page) -> None:
    page.wait_for_url(re.compile(r"checkout\.stripe\.com"), timeout=30000)
    page.wait_for_timeout(2500)

    email = page.locator('input[name="email"], input[type="email"]').first
    if email.count() and email.is_visible() and not email.input_value():
        email.fill("e2e-promo@nebenkosten-ninja.de")

    # Reveal the promo field (Stripe styling covers the trigger → force click),
    # then apply the code.
    if page.locator('input[name="promotionCode"], input[id="promotionCode"]').count() == 0:
        add = page.get_by_text("Promo-Code hinzufügen", exact=False)
        if add.count():
            add.first.click(force=True)
            page.wait_for_timeout(1000)

    promo_input = page.locator(
        'input[name="promotionCode"], input[id="promotionCode"], input[placeholder*="Code"], input[placeholder*="code"]'
    ).first
    promo_input.wait_for(state="visible", timeout=15000)
    promo_input.fill(PROMO)
    page.get_by_text("Anwenden", exact=True).first.click(force=True)
    # Wait until the code is accepted and the total drops to 0.
    page.wait_for_timeout(3500)


def main() -> None:
    key = load_key()
    if not key:
        print("SKIP: kein STRIPE_SECRET_KEY gesetzt.")
        return
    if key.startswith("sk_live") or key.startswith("rk_live"):
        print("ABBRUCH: Live-Key erkannt — dieser Test braucht sk_test_...")
        sys.exit(2)

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page(viewport={"width": 1280, "height": 1000})
        page.goto(BASE)
        page.wait_for_load_state("networkidle")
        page.get_by_role("button", name="Jetzt kostenlos prüfen").first.click()
        page.wait_for_timeout(400)
        page.locator("input[type=file]").set_input_files(FIXTURE)
        page.wait_for_timeout(3000)
        page.get_by_role("button", name="Abrechnung prüfen").click()
        page.wait_for_timeout(800)
        page.get_by_role("button", name="Report freischalten").click()

        apply_promo(page)

        # After a 100 % code the page should show a 0 € total somewhere.
        body = page.inner_text("body")
        check("Rabatt angewendet (0 € sichtbar)", "0,00" in body or "0 €" in body)

        # Submit the 0 € order (button text becomes e.g. "Bestellung aufgeben").
        page.get_by_test_id("hosted-payment-submit-button").click()

        page.wait_for_url(re.compile(r"localhost:5173.*"), timeout=45000)
        page.wait_for_timeout(2500)
        check("zurück auf der App", "localhost:5173" in page.url)
        check("Report per Gratis-Code freigeschaltet",
              page.locator("text=Komplett-Report freigeschaltet").is_visible())
        check("Widerspruchsbrief sichtbar", page.locator("text=Ihr Widerspruchsbrief").is_visible())

        browser.close()

    if failures:
        print(f"\n{len(failures)} CHECK(S) FAILED")
        sys.exit(1)
    print("\nPROMO-CODE (100 %) CHECKOUT: ALL CHECKS PASSED")


if __name__ == "__main__":
    main()
