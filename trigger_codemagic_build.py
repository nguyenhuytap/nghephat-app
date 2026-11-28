# -*- coding: utf-8 -*-
r"""
Add https://github.com/nguyenhuytap/nghephat-app.git in Codemagic via headless Chrome 9236
and trigger 'Start new build' (mac_mini_m2 -> App Store Connect TestFlight App 6840239081).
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
        "https://codemagic.io/apps"
    ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(5)

    try:
        with sync_playwright() as p:
            b = p.chromium.connect_over_cdp("http://127.0.0.1:9236", timeout=30000)
            ctx = b.contexts[0]
            cm = ctx.pages[0] if ctx.pages else ctx.new_page()
            cm.goto("https://codemagic.io/apps", wait_until="domcontentloaded", timeout=45000)
            cm.wait_for_timeout(5000)

            # Dismiss cookie banner
            cont_btn = cm.locator("button:has-text('Continue')")
            if cont_btn.count() > 0 and cont_btn.first.is_visible():
                cont_btn.first.click()
                cm.wait_for_timeout(800)

            body_txt = cm.locator("body").inner_text()
            if "nghephat-app" not in body_txt:
                cm.locator("text='Add application'").first.click()
                cm.wait_for_timeout(2000)

                # Step 1: Click 'Next: Connect repository'
                next_btn = cm.locator("button:has-text('Next: Connect repository')").first
                if next_btn.count() > 0 and next_btn.is_visible():
                    next_btn.click()
                    cm.wait_for_timeout(2000)

                # Step 2: Select HTTPS/SSH and click 'Next: Add repository'
                cm.evaluate("""() => {
                    const lbls = [...document.querySelectorAll('label')];
                    const httpsLbl = lbls.find(l => (l.innerText || '').includes('HTTPS/SSH'));
                    if (httpsLbl) httpsLbl.click();
                }""")
                cm.wait_for_timeout(1000)
                cm.locator("button:has-text('Next: Add repository')").first.click()
                cm.wait_for_timeout(2500)

                # Step 3: Now we are on 'Clone repository from URL'!
                # 3a. Click 'Public repository'
                cm.evaluate("""() => {
                    const lbls = [...document.querySelectorAll('label, span, div')].filter(e => e.offsetParent !== null);
                    const pub = lbls.find(l => (l.innerText || '').trim() === 'Public repository');
                    if (pub) pub.click();
                }""")
                cm.wait_for_timeout(600)

                # 3b. Fill Repository URL input using Playwright locator
                url_inps = cm.locator("input[type='text'], input[type='url'], input:not([type='radio']):not([type='checkbox'])")
                for i in range(url_inps.count()):
                    inp = url_inps.nth(i)
                    if inp.is_visible():
                        inp.click()
                        inp.fill("https://github.com/nguyenhuytap/nghephat-app.git")
                        break
                cm.wait_for_timeout(800)

                # 3c. Select 'React Native' project type
                cm.evaluate("""() => {
                    const els = [...document.querySelectorAll('label, span, div')].filter(e => e.offsetParent !== null);
                    const rn = els.find(e => (e.innerText || '').trim() === 'React Native');
                    if (rn) rn.click();
                }""")
                cm.wait_for_timeout(800)
                cm.screenshot(path=str(ART_DIR / "codemagic_step3_filled.jpg"), type="jpeg", quality=88)

                # 3d. Click 'Finish: Add application'
                fin_btn = cm.locator("button:has-text('Finish: Add application')").first
                if fin_btn.count() > 0:
                    fin_btn.click()
                    cm.wait_for_timeout(6000)

            cm.screenshot(path=str(ART_DIR / "codemagic_app_ready.jpg"), type="jpeg", quality=88)
            print("[CM APP READY URL]:", cm.url)
            print("[CM APP READY TEXT]:\n", cm.locator("body").inner_text()[:1200])

            # Step 4: Click 'Start new build' or 'Start your first build'
            start_btn = cm.locator("button:has-text('Start new build'), button:has-text('Start your first build')").first
            if start_btn.count() > 0 and start_btn.is_visible():
                start_btn.click()
                cm.wait_for_timeout(3500)
                cm.screenshot(path=str(ART_DIR / "codemagic_build_modal.jpg"), type="jpeg", quality=88)

                # Select main branch / ios-release workflow and click 'Start new build' inside modal
                confirm_btns = cm.locator("button:has-text('Start new build')")
                if confirm_btns.count() > 0:
                    confirm_btns.last.click()
                    cm.wait_for_timeout(6000)

            cm.screenshot(path=str(ART_DIR / "codemagic_build_running.jpg"), type="jpeg", quality=88)
            print("[CM BUILD RUNNING URL]:", cm.url)
            print("[CM BUILD RUNNING TEXT]:\n", cm.locator("body").inner_text()[:1200])

    finally:
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except Exception:
            proc.kill()


if __name__ == "__main__":
    main()
