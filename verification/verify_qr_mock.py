from playwright.sync_api import sync_playwright, expect
import time

def verify_qr_code():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context()
        page = context.new_page()

        # 1. Go directly to dashboard (since we have mock server with auto-user)
        page.goto("http://localhost:3001/dashboard")

        # 2. Open QR Code Modal
        # Click the QR code button in the sidebar (user profile)
        page.click("#showQrBtn")

        # 3. Verify Modal is visible
        modal = page.locator("#qrModal")
        expect(modal).to_be_visible()

        # 4. Verify Canvas (QR Code) is present
        # Wait a bit for the QR code to be generated
        time.sleep(1)
        canvas = page.locator("#qrCanvas")
        expect(canvas).to_be_visible()

        # 5. Take Screenshot
        page.screenshot(path="verification/qr_code_verification.png")
        print("Screenshot taken")

        browser.close()

if __name__ == "__main__":
    verify_qr_code()
