# -*- coding: utf-8 -*-
r"""
Add all 4 signing variables to group 'appstore' in Codemagic using key_inp's exact bounding_box
offset:
  - 'Select group' / 'Search for group...' box: (key_box.x + 450, key_box.y + 19)
  - 'appstore' popup option directly below it:  (key_box.x + 450, key_box.y + 72)
Then click Add and start the clean Codemagic iOS TestFlight build!
"""
import os
import sys
import time
import json
import pathlib
import subprocess
from playwright.sync_api import sync_playwright

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

ART_DIR = pathlib.Path(r"C:\Users\ADMIN\.gemini\antigravity\brain\7868002b-38f7-4277-a93d-9cd7a706bf20")


def main():
    asc_p8 = pathlib.Path(r"D:\keys\AuthKey_VHNVTX4YK5.p8").read_text(encoding="utf-8").strip()
    cert_key = pathlib.Path(r"D:\keys\ios\dist.key").read_text(encoding="utf-8").strip()

    env_vars = [
        ("APP_STORE_CONNECT_KEY_IDENTIFIER", "VHNVTX4YK5"),
        ("APP_STORE_CONNECT_ISSUER_ID", "206e0a74-8710-4b82-83cf-7daa72b7c353"),
        ("APP_STORE_CONNECT_PRIVATE_KEY", asc_p8),
        ("CERTIFICATE_PRIVATE_KEY", cert_key),
    ]

    chrome_exe = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
    user_dir = r"D:\PROJECT GAME TOWER DEFENCE\chrome-profile-9236"
    proc = subprocess.Popen([
        chrome_exe,
        "--remote-debugging-port=9236",
        f"--user-data-dir={user_dir}",
        "--remote-allow-origins=*",
        "--no-first-run",
        "--no-default-browser-check",
        "--disable-blink-features=AutomationControlled",
        "--headless=new",
        "--window-size=1920,1080",
        "https://codemagic.io/app/6b0a4b88fad88af2727b0674/settings"
    ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(5)

    try:
        with sync_playwright() as p:
            b = p.chromium.connect_over_cdp("http://127.0.0.1:9236", timeout=30000)
            ctx = b.contexts[0]
            cm = ctx.pages[0] if ctx.pages else ctx.new_page()
            cm.set_viewport_size({"width": 1920, "height": 1080})
            cm.goto("https://codemagic.io/app/6b0a4b88fad88af2727b0674/settings", wait_until="domcontentloaded", timeout=45000)
            cm.wait_for_timeout(5000)

            # Click 'Environment variables' tab
            cm.evaluate("""() => {
                const els = [...document.querySelectorAll('button, a, div, span')].filter(e => e.offsetParent !== null && (e.innerText || '').trim() === 'Environment variables');
                if (els.length) els[0].click();
            }""")
            cm.wait_for_timeout(2500)

            existing_keys = cm.evaluate("() => [...document.querySelectorAll('input')].map(i => (i.value || '').trim())")
            print("INITIAL EXISTING KEYS:", [x for x in existing_keys if x and x != 'on'])

            for k_name, k_val in env_vars:
                if k_name in existing_keys:
                    print(f"  [ALREADY EXISTS ✓] {k_name}")
                    continue

                # 1. Fill Variable name
                key_inp = cm.locator("input[name='key']").first
                key_inp.click()
                key_inp.fill(k_name)
                cm.wait_for_timeout(300)

                # 2. Fill Variable value
                val_inp = cm.locator("textarea[name='value']").first
                val_inp.click()
                val_inp.fill(k_val)
                cm.wait_for_timeout(400)

                # 3. Get key_inp and val_inp bounding boxes:
                # Select group is to the RIGHT of val_inp (x = v_box.x + v_box.width + 80 ~ 1175),
                # and vertically aligned with key_inp (y = k_box.y + 19), with popup option at (y = k_box.y + 72)!
                k_box = key_inp.bounding_box()
                v_box = val_inp.bounding_box()
                gx = v_box["x"] + v_box["width"] + 80
                gy_input = k_box["y"] + 19
                gy_popup = k_box["y"] + 72
                print(f"  [CLICK GROUP for {k_name}] input=({gx:.0f}, {gy_input:.0f}) -> popup=({gx:.0f}, {gy_popup:.0f})")

                cm.mouse.click(gx, gy_input)
                cm.wait_for_timeout(600)
                cm.mouse.click(gx, gy_popup)
                cm.wait_for_timeout(700)

                add_btn = cm.locator("button[type='submit']:has-text('Add')").first
                print(f"  [ADD BTN ENABLED for {k_name}]:", not add_btn.is_disabled())
                if not add_btn.is_disabled():
                    add_btn.click()
                    cm.wait_for_timeout(2500)

                existing_keys = cm.evaluate("() => [...document.querySelectorAll('input')].map(i => (i.value || '').trim())")
                print(f"  [AFTER ADD {k_name}] TABLE KEYS:", [x for x in existing_keys if x and x != 'on'])

            cm.screenshot(path=str(ART_DIR / "codemagic_env_all4_verified.jpg"), type="jpeg", quality=88)

            # 4. Cancel any old running build if still running, then start new build with all 4 variables!
            start_btn = cm.locator("button.app-header-buttons-start-new-build, button:has-text('Start new build')").first
            if start_btn.count() > 0 and start_btn.is_visible():
                start_btn.click()
                cm.wait_for_timeout(3000)
                cm.evaluate("""() => {
                    const modalBtns = [...document.querySelectorAll('#portal button, .modal button')].filter(b => (b.innerText || '').includes('Start new build'));
                    if (modalBtns.length > 0) modalBtns[modalBtns.length - 1].click();
                }""")
                cm.wait_for_timeout(6000)

            cm.screenshot(path=str(ART_DIR / "codemagic_build_with_4vars.jpg"), type="jpeg", quality=88)
            print("[CM BUILD WITH 4 VARS URL]:", cm.url)
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except Exception:
            proc.kill()


if __name__ == "__main__":
    main()
