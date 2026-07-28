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


def de_promo_toggle() -> str:
    return "Gutscheincode?"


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


def complete_stripe_zero_order(page) -> None:
    """The discount is applied server-side, so Stripe opens straight at 0 € with
    a 'Complete order' button (no card, no promo field)."""
    page.wait_for_url(re.compile(r"checkout\.stripe\.com"), timeout=30000)
    page.wait_for_timeout(2500)

    email = page.locator('input[name="email"], input[type="email"]').first
    if email.count() and email.is_visible() and not email.input_value():
        email.fill("e2e-promo@nebenkosten-ninja.de")

    body = page.inner_text("body")
    check("Stripe zeigt 0 € (Rabatt server-seitig)", "0,00" in body or "0.00" in body or "0 €" in body)

    page.get_by_test_id("hosted-payment-submit-button").click()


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

        # Enter the promo code in OUR field (not Stripe's), then unlock.
        page.get_by_text(de_promo_toggle(), exact=False).first.click()
        page.wait_for_timeout(300)
        page.get_by_placeholder("Code eingeben").fill(PROMO)

        # § 356 Abs. 5 BGB double-declaration checkbox: the pay button is aria-disabled
        # (not natively disabled, so it stays keyboard/screen-reader focusable) without
        # it — the real gate is in the click handler. Prove behaviorally that clicking
        # it unchecked does NOT start a checkout (no navigation at all), even with a
        # valid 100%-off promo code already entered, before checking the box for real.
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
        check("clicking without consent does NOT start checkout (even with promo applied)", page.url == url_before_blocked_click)

        page.locator("#widerruf-consent").check()
        check("pay button no longer aria-disabled after consent checkbox", pay_button.get_attribute("aria-disabled") == "false")
        pay_button.click()

        complete_stripe_zero_order(page)

        page.wait_for_url(re.compile(r"localhost:5173.*"), timeout=45000)
        page.wait_for_timeout(2500)
        check("zurück auf der App", "localhost:5173" in page.url)
        check("Report per Gratis-Code freigeschaltet",
              page.locator("text=Komplett-Report freigeschaltet").is_visible())
        check("Widerspruchsbrief sichtbar", page.locator("text=Dein Widerspruchsbrief").is_visible())

        browser.close()

    if failures:
        print(f"\n{len(failures)} CHECK(S) FAILED")
        sys.exit(1)
    print("\nPROMO-CODE (100 %) CHECKOUT: ALL CHECKS PASSED")


if __name__ == "__main__":
    main()
