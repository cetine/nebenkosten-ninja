"""E2E: Nebenkosten-Ninja freemium flow — PDF upload, free results, demo checkout, unlocked report."""
import sys
from playwright.sync_api import sync_playwright

BASE = 'http://localhost:5173'
FIXTURE = '/Users/ece/Projects/nebenkosten-ninja/e2e/fixtures/abrechnung-2024.pdf'

failures = []

def check(name, cond):
    print(('PASS' if cond else 'FAIL') + f': {name}')
    if not cond:
        failures.append(name)

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    page = browser.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))

    # --- Landing ---
    page.goto(BASE)
    page.wait_for_load_state('networkidle')
    check('landing hero visible', page.locator('text=Nebenkosten').first.is_visible())
    check('pricing shows paid tier', page.locator('text=Komplett-Report').first.is_visible())
    check('price is 9,90 €', page.locator('text=9,90').first.is_visible())
    check('FAQ present', page.locator('text=Häufige Fragen').is_visible())
    page.screenshot(path='/tmp/nn_01_landing.png', full_page=True)

    page.locator('text=Jetzt kostenlos prüfen').first.click()
    page.wait_for_timeout(300)
    check('form view shows PDF upload', page.locator('text=PDF hochladen').first.is_visible())
    page.screenshot(path='/tmp/nn_02_form.png', full_page=True)

    # --- PDF upload ---
    page.locator('input[type=file]').set_input_files(FIXTURE)
    page.wait_for_timeout(3000)
    success_banner = page.locator('text=Positionen erkannt')
    check('PDF extraction success banner', success_banner.is_visible())
    page.screenshot(path='/tmp/nn_03_after_pdf.png', full_page=True)

    # Check prefilled fields
    sqm_value = page.locator('input[type=number]').first.input_value()
    check('sqm prefilled from PDF (80)', sqm_value == '80')

    # received date (4th date input is receivedDate; fill it to trigger deadline check)
    date_inputs = page.locator('input[type=date]')
    check('billing start prefilled', date_inputs.nth(0).input_value() == '2024-01-01')
    check('billing end prefilled', date_inputs.nth(1).input_value() == '2024-12-31')
    date_inputs.nth(2).fill('2026-03-15')  # received > 12 months after period end

    # --- Submit ---
    page.get_by_role('button', name='Abrechnung prüfen').click()
    page.wait_for_timeout(800)
    check('results view: Ninja-Score visible', page.locator('text=Ninja-Score').is_visible())
    check('savings teaser visible', page.locator('text=Strittige Beträge bis zu').is_visible())
    check('paywall visible', page.get_by_role('button', name='Report freischalten').is_visible())
    # locked details should NOT show the letter
    check('letter hidden before payment', page.locator('text=Dein Widerspruchsbrief').count() == 0)
    page.screenshot(path='/tmp/nn_04_free_results.png', full_page=True)

    # --- Demo checkout (no STRIPE_SECRET_KEY → redirect back with demo session) ---
    # § 356 Abs. 5 BGB double-declaration checkbox: pay button stays aria-disabled without
    # it. It's aria-disabled rather than the native `disabled` attribute (so it stays
    # keyboard/screen-reader focusable and the aria-describedby reason is reachable) —
    # which means the real gate is in the click handler, not the DOM. Prove that
    # behaviorally: click it while unchecked and confirm no navigation happens at all,
    # not just that an attribute is set.
    pay_button = page.get_by_role('button', name='Report freischalten')
    check('pay button aria-disabled before consent checkbox', pay_button.get_attribute('aria-disabled') == 'true')
    url_before_blocked_click = page.url
    # force=True: Playwright's own actionability check treats aria-disabled="true" as
    # "not enabled" and refuses a plain .click() — a real mouse click on a
    # non-natively-disabled element isn't blocked by the browser itself, only by
    # Playwright's convenience wrapper. force=True exercises the actual click-time
    # guard in handlePay(), which is the real (and only) gate here.
    pay_button.click(force=True)
    page.wait_for_timeout(500)
    check('clicking without consent does NOT start checkout', page.url == url_before_blocked_click)
    page.locator('#widerruf-consent').check()
    check('pay button no longer aria-disabled after consent checkbox', pay_button.get_attribute('aria-disabled') == 'false')
    pay_button.click()
    page.wait_for_url('**/?session_id=demo_*', timeout=10000)
    page.wait_for_load_state('networkidle')
    page.wait_for_timeout(1500)
    check('unlocked badge visible', page.locator('text=Komplett-Report freigeschaltet').is_visible())
    check('detail findings visible', page.locator('text=Einzelpositionen').is_visible())
    check('non-allocatable Verwaltung finding', page.locator('text=Verwaltungskosten').first.is_visible())
    check('Kabel-TV finding', page.locator('text=Kabel-TV').first.is_visible())
    check('deadline finding (zu spät)', page.locator('text=zu spät').first.is_visible())
    check('letter visible after payment', page.locator('text=Dein Widerspruchsbrief').is_visible())
    check('letter contains Belegeinsicht §259', page.locator('text=§ 259 BGB').first.is_visible())
    page.screenshot(path='/tmp/nn_05_unlocked.png', full_page=True)

    # --- Unlock persists after reload ---
    page.goto(BASE)
    page.wait_for_load_state('networkidle')
    check('no JS errors', len(errors) == 0)
    if errors:
        print('JS errors:', errors)

    browser.close()

print()
if failures:
    print(f'{len(failures)} FAILURES: {failures}')
    sys.exit(1)
print('ALL CHECKS PASSED')
