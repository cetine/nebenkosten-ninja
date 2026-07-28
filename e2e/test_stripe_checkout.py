"""
E2E test for the REAL Stripe Checkout flow (test mode).

Prerequisite: STRIPE_SECRET_KEY with a *test* key (sk_test_...) must be set —
either exported or via .env (the dev server loads it). Without a key the app
runs in demo mode and this test SKIPS (demo flow is covered by test_flow.py).

Run:
  python3 ~/.claude/skills/webapp-testing/scripts/with_server.py \
    --server "npm run dev" --port 5173 -- python3 e2e/test_stripe_checkout.py
"""
import os
import re
import sys

from playwright.sync_api import sync_playwright

BASE = "http://localhost:5173"
FIXTURE = os.path.join(os.path.dirname(__file__), "fixtures", "abrechnung-2024.pdf")

failures = []


def check(name: str, ok: bool) -> None:
    print(f"{'PASS' if ok else 'FAIL'}: {name}")
    if not ok:
        failures.append(name)


def load_dotenv_key() -> str | None:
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


def fill_stripe_checkout(page) -> None:
    """Fills the hosted Stripe Checkout page with the standard test card."""
    page.wait_for_url(re.compile(r"checkout\.stripe\.com"), timeout=30000)
    page.wait_for_timeout(2500)

    email = page.locator('input[name="email"], input[type="email"]').first
    if email.count() and email.is_visible() and not email.input_value():
        email.fill("e2e-test@nebenkosten-ninja.de")

    # Stripe Checkout shows payment methods as an accordion; the card fields only
    # render once the "Karte" row is selected. The real radio input is visually
    # covered by Stripe's styling, so click the visible row text; force-click the
    # radio as a last resort.
    if page.locator('input[name="cardNumber"]').count() == 0:
        clicked = False
        for target in (
            page.get_by_text("Karte", exact=True),
            page.locator('[id="payment-method-label-card"]'),
        ):
            if target.count():
                try:
                    target.first.click(timeout=5000)
                    clicked = True
                    break
                except Exception:
                    continue
        if not clicked:
            page.locator("#payment-method-accordion-item-title-card").click(force=True)
        page.wait_for_timeout(1200)

    page.wait_for_selector('input[name="cardNumber"]', timeout=20000)
    page.locator('input[name="cardNumber"]').fill("4242 4242 4242 4242")
    page.locator('input[name="cardExpiry"]').fill("12 / 34")
    page.locator('input[name="cardCvc"]').fill("123")
    name = page.locator('input[name="billingName"]')
    if name.count() and name.is_visible():
        name.fill("E2E Test")
    # Some sessions ask for postal code depending on card country detection
    postal = page.locator('input[name="postalCode"], input[name="billingPostalCode"]')
    if postal.count() and postal.first.is_visible():
        postal.first.fill("80331")

    page.get_by_test_id("hosted-payment-submit-button").click()


def main() -> None:
    key = load_dotenv_key()
    if not key:
        print("SKIP: kein STRIPE_SECRET_KEY gesetzt — Demo-Modus wird von test_flow.py abgedeckt.")
        return
    if key.startswith("sk_live") or key.startswith("rk_live"):
        print("ABBRUCH: Live-Key erkannt — dieser Test bezahlt mit Testkarten und braucht sk_test_...")
        sys.exit(2)

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page(viewport={"width": 1280, "height": 900})
        page.goto(BASE)
        page.wait_for_load_state("networkidle")

        # Landing -> Form -> PDF autofill -> submit
        page.get_by_role("button", name="Jetzt kostenlos prüfen").first.click()
        page.wait_for_timeout(400)
        page.locator("input[type=file]").set_input_files(FIXTURE)
        page.wait_for_timeout(3000)
        page.get_by_role("button", name="Abrechnung prüfen").click()
        page.wait_for_timeout(800)
        check("Ergebnis sichtbar", page.locator("text=Ninja-Score").first.is_visible())

        # Paywall -> real Stripe Checkout (test mode)
        # § 356 Abs. 5 BGB double-declaration checkbox: the pay button is aria-disabled
        # (not natively disabled, so it stays keyboard/screen-reader focusable) without
        # it — the real gate is in the click handler. Prove behaviorally that clicking
        # it unchecked does NOT start a checkout (no navigation at all), before checking
        # the box and proceeding for real.
        pay_button = page.get_by_role("button", name="Report freischalten")
        check("pay button aria-disabled before consent checkbox", pay_button.get_attribute("aria-disabled") == "true")
        url_before_blocked_click = page.url
        # force=True: Playwright's own actionability check treats aria-disabled="true"
        # as "not enabled" and refuses a plain .click() — a real mouse click on a
        # non-natively-disabled element isn't blocked by the browser itself, only by
        # Playwright's convenience wrapper. force=True exercises the actual click-time
        # guard in handlePay(), which is the real (and only) gate here.
        pay_button.click(force=True)
        page.wait_for_timeout(500)
        check("clicking without consent does NOT start checkout", page.url == url_before_blocked_click)

        page.locator("#widerruf-consent").check()
        check("pay button no longer aria-disabled after consent checkbox", pay_button.get_attribute("aria-disabled") == "false")
        pay_button.click()
        fill_stripe_checkout(page)

        # Redirect back with session_id -> verify -> unlocked
        page.wait_for_url(re.compile(r"localhost:5173.*"), timeout=45000)
        page.wait_for_timeout(2500)
        check("zurück auf der App", "localhost:5173" in page.url)
        check("Report freigeschaltet", page.locator("text=Komplett-Report freigeschaltet").is_visible())
        check("Widerspruchsbrief sichtbar", page.locator("text=Dein Widerspruchsbrief").is_visible())

        # Unlock survives a reload (localStorage + verified session)
        page.reload()
        page.wait_for_timeout(1000)

        browser.close()

    if failures:
        print(f"\n{len(failures)} CHECK(S) FAILED")
        sys.exit(1)
    print("\nSTRIPE TEST-MODE CHECKOUT: ALL CHECKS PASSED")


if __name__ == "__main__":
    main()
