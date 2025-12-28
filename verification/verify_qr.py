from playwright.sync_api import sync_playwright, expect
import time

def verify_qr_code():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context()
        page = context.new_page()

        # 1. Register a new user
        page.goto("http://localhost:3000/register")

        # Fill registration form
        email = f"testuser_{int(time.time())}@example.com"
        page.fill("input[name='name']", "Test User")
        page.fill("input[name='email']", email)
        page.fill("input[name='password']", "password123")
        page.fill("input[name='phone']", "1234567890")

        # Submit registration
        page.click("button[type='submit']")

        # Check if we are still on register page (error)
        time.sleep(1)
        if "register" in page.url:
            print("Still on register page, checking for errors...")
            # try to find error message
            try:
                error = page.locator(".alert-danger").inner_text()
                print(f"Error: {error}")
            except:
                print("No error alert found")

        # Wait for redirection to login
        try:
            page.wait_for_url("**/login", timeout=5000)
            print("Redirected to login")
        except:
            print(f"Current URL: {page.url}")

        # Login
        if "login" in page.url:
            page.fill("input[name='email']", email)
            page.fill("input[name='password']", "password123")
            page.click("button[type='submit']")
            page.wait_for_url("**/dashboard")
            print("Logged in successfully")
        elif "dashboard" in page.url:
            print("Auto-logged in successfully")
        else:
            print(f"Unexpected URL: {page.url}")
            browser.close()
            return

        # 2. Open QR Code Modal
        # Click the QR code button in the sidebar (user profile)
        page.click("#showQrBtn")

        # 3. Verify Modal is visible
        modal = page.locator("#qrModal")
        expect(modal).to_be_visible()

        # 4. Verify Canvas (QR Code) is present
        canvas = page.locator("#qrCanvas")
        expect(canvas).to_be_visible()

        # 5. Take Screenshot
        page.screenshot(path="verification/qr_code_verification.png")
        print("Screenshot taken")

        browser.close()

if __name__ == "__main__":
    verify_qr_code()
