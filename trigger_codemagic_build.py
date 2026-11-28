# -*- coding: utf-8 -*-
r"""
1. Commit & push updated codemagic.yaml (with APP_STORE_APPLE_ID: 6840239081) to GitHub nguyenhuytap/nghephat-app.
2. Create Internal TestFlight Beta Group 'Team' on App Store Connect App 6840239081 via asc.mjs.
3. Add nghephat-app in Codemagic via headless Chrome 9236 and click 'Start new build' (mac_mini_m2 -> TestFlight).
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
APP_DIR = pathlib.Path(r"D:\nghephat-app")


def main():
    # 1. Push updated codemagic.yaml & eas.json to GitHub
    subprocess.run(["git", "add", "-A"], cwd=str(APP_DIR), check=True)
    subprocess.run(["git", "commit", "-m", "Set APP_STORE_APPLE_ID 6840239081 for TestFlight publishing"], cwd=str(APP_DIR), capture_output=True)
    r_push = subprocess.run(["git", "push", "origin", "main"], cwd=str(APP_DIR), capture_output=True, text=True)
    print("[GIT PUSH 6840239081]:", r_push.returncode)

    # 2. Ensure Internal TestFlight group exists for App 6840239081
    bg_payload = json.dumps({
        "data": {
            "type": "betaGroups",
            "attributes": {
                "name": "Team",
                "isInternalGroup": True,
                "hasAccessToAllBuilds": True,
            },
            "relationships": {
                "app": {
                    "data": {"type": "apps", "id": "6840239081"}
                }
            }
        }
    })
    r_bg = subprocess.run(["node", r"D:\claude-kit\tools\asc.mjs", "POST", "/v1/betaGroups", bg_payload], capture_output=True, text=True)
    print("[ASC TESTFLIGHT GROUP]:", r_bg.stdout.strip()[:250])

    # 3. Connect nghephat-app in Codemagic & trigger build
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
                next_btn = cm.locator("button:has-text('Next: Connect repository')").first
                if next_btn.count() > 0 and next_btn.is_visible():
                    next_btn.click()
                    cm.wait_for_timeout(3500)

                cm.screenshot(path=str(ART_DIR / "codemagic_step2.jpg"), type="jpeg", quality=88)
                print("[CM STEP 2 TEXT]:\n", cm.locator("body").inner_text()[:1500])

                # Click GitHub provider if needed, then select nguyenhuytap/nghephat-app
                gh_item = cm.locator("text='GitHub'").first
                if gh_item.count() > 0 and gh_item.is_visible():
                    gh_item.click()
                    cm.wait_for_timeout(2000)

                # Search or select nghephat-app in repository dropdown/input
                inputs = cm.locator("input")
                for i in range(inputs.count()):
                    inp = inputs.nth(i)
                    if inp.is_visible():
                        ph = (inp.get_attribute("placeholder") or "").lower()
                        if "repo" in ph or "search" in ph or "select" in ph or ph == "":
                            inp.click()
                            cm.wait_for_timeout(1000)
                            inp.fill("nghephat-app")
                            cm.wait_for_timeout(2000)
                            break

                repo_opt = cm.locator("text=/nghephat-app/i").first
                if repo_opt.count() > 0 and repo_opt.is_visible():
                    repo_opt.click()
                    cm.wait_for_timeout(1500)

                # Select React Native App project type if asked
                rn_opt = cm.locator("text='React Native App'").first
                if rn_opt.count() > 0 and rn_opt.is_visible():
                    rn_opt.click()
                    cm.wait_for_timeout(1000)

                cm.screenshot(path=str(ART_DIR / "codemagic_step3.jpg"), type="jpeg", quality=88)
                print("[CM STEP 3 TEXT]:\n", cm.locator("body").inner_text()[:1500])

                fin_btn = cm.locator("button:has-text('Finish: Add application')").first
                if fin_btn.count() > 0 and fin_btn.is_visible():
                    fin_btn.click()
                    cm.wait_for_timeout(5000)

            cm.screenshot(path=str(ART_DIR / "codemagic_app_page.jpg"), type="jpeg", quality=88)
            print("[CM APP URL]:", cm.url)
            print("[CM APP TEXT]:\n", cm.locator("body").inner_text()[:1200])

            # Click 'Start new build' or 'Start your first build'
            start_btn = cm.locator("button:has-text('Start new build'), button:has-text('Start your first build')").first
            if start_btn.count() > 0 and start_btn.is_visible():
                start_btn.click()
                cm.wait_for_timeout(3500)
                cm.screenshot(path=str(ART_DIR / "codemagic_start_build_modal.jpg"), type="jpeg", quality=88)
                confirm_start = cm.locator("button:has-text('Start new build')").last
                if confirm_start.count() > 0 and confirm_start.is_visible():
                    confirm_start.click()
                    cm.wait_for_timeout(5000)
                cm.screenshot(path=str(ART_DIR / "codemagic_build_started.jpg"), type="jpeg", quality=88)
                print("[CM BUILD STARTED URL]:", cm.url)
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except Exception:
            proc.kill()


if __name__ == "__main__":
    main()
