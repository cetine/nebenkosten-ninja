"""
E2E test for the on-device OCR fallback on scanned (image-only) PDFs.

Uploads a PDF that has no text layer -> the app should NOT dead-end at manual
entry, but offer "Text automatisch erkennen". Clicking it runs tesseract.js in
the browser, and the form fills from the recognised text.

Run:
  python3 ~/.claude/skills/webapp-testing/scripts/with_server.py \
    --server "npm run dev" --port 5173 -- python3 e2e/test_ocr.py
"""
import os
import sys

from playwright.sync_api import sync_playwright

BASE = "http://localhost:5173"
FIXTURE = os.path.join(os.path.dirname(__file__), "fixtures", "scan-abrechnung.pdf")

failures = []


def check(name: str, ok: bool) -> None:
    print(f"{'PASS' if ok else 'FAIL'}: {name}")
    if not ok:
        failures.append(name)


def main() -> None:
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page(viewport={"width": 1280, "height": 1000})
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(BASE)
        page.wait_for_load_state("networkidle")
        page.get_by_text("Jetzt kostenlos prüfen").first.click()
        page.wait_for_timeout(400)

        page.locator("input[type=file]").set_input_files(FIXTURE)

        # Scanned PDF detected -> OCR offer appears (not a dead-end error).
        btn = page.get_by_role("button", name="Text automatisch erkennen")
        btn.wait_for(state="visible", timeout=20000)
        check("scanned PDF offers OCR instead of dead-end", btn.is_visible())

        btn.click()

        # OCR fetches the German model + runs WASM: allow generous time.
        success = page.locator("text=Positionen erkannt")
        success.wait_for(state="visible", timeout=120000)
        text = success.inner_text()
        check("OCR filled positions from the scanned image", "Positionen erkannt" in text)
        print("   ->", text.strip())

        # The recognised amounts should have reached the cost form.
        body = page.inner_text("body")
        check("Grundsteuer recognised", "Grundsteuer" in body)
        check("no JS errors", not errors)
        if errors:
            print("   JS errors:", errors[:3])

        browser.close()

    if failures:
        print(f"\n{len(failures)} CHECK(S) FAILED")
        sys.exit(1)
    print("\nOCR (scanned PDF) FALLBACK: ALL CHECKS PASSED")


if __name__ == "__main__":
    main()
