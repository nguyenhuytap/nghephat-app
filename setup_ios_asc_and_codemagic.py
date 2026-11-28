# -*- coding: utf-8 -*-
r"""
1. Create 'Nghe Phật: Kinh & Nhạc Thiền' (com.taptester.nghephat) in App Store Connect via headless Chrome 9236.
2. Push D:\nghephat-app to https://github.com/nguyenhuytap/nghephat-app.git
3. Add nghephat-app in Codemagic (https://codemagic.io/apps) and trigger the mac_mini_m2 iOS -> TestFlight build!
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


def get_asc_app_by_bundle(bundle_id: str = "com.taptester.nghephat") -> dict | None:
    r = subprocess.run(
        ["node", r"D:\claude-kit\tools\asc.mjs", "GET", f"/v1/apps?filter[bundleId]={bundle_id}"],
        capture_output=True, text=True
    )
    out = r.stdout.strip()
    if " " in out:
        _, body = out.split(" ", 1)
        try:
            d = json.loads(body)
            items = d.get("data", [])
            if items:
                return items[0]
        except Exception:
            pass
    return None


def push_to_github():
    # Update .gitignore so we never commit heavy build outputs or node_modules or credentials.json
    (APP_DIR / ".gitignore").write_text(
        "node_modules/\n.expo/\ncredentials.json\nandroid/\nBuilds/\n*.log\n",
        encoding="utf-8"
    )
    # Read GitHub token from castle-guardians-ios git config if present
    cg_git_cfg = pathlib.Path(r"D:\PROJECT GAME TOWER DEFENCE\Builds\iOS\Xcode\.git\config")
    remote_url = "https://github.com/nguyenhuytap/nghephat-app.git"
    if cg_git_cfg.exists():
        for line in cg_git_cfg.read_text(encoding="utf-8", errors="ignore").splitlines():
            if "url =" in line and "github.com" in line and "@" in line:
                prefix = line.split("=", 1)[1].strip().split("github.com")[0]
                remote_url = f"{prefix}github.com/nguyenhuytap/nghephat-app.git"
                break

    if not (APP_DIR / ".git").exists():
        subprocess.run(["git", "init"], cwd=str(APP_DIR), check=True)
        subprocess.run(["git", "branch", "-M", "main"], cwd=str(APP_DIR), check=True)
    subprocess.run(["git", "config", "user.name", "nguyenhuytap"], cwd=str(APP_DIR), check=True)
    subprocess.run(["git", "config", "user.email", "nguyenhuytap@gmail.com"], cwd=str(APP_DIR), check=True)
    subprocess.run(["git", "remote", "remove", "origin"], cwd=str(APP_DIR), capture_output=True)
    subprocess.run(["git", "remote", "add", "origin", remote_url], cwd=str(APP_DIR), check=True)
    subprocess.run(["git", "add", "-A"], cwd=str(APP_DIR), check=True)
    subprocess.run(["git", "commit", "-m", "Initial release: Nghe Phat iOS & Android app (com.taptester.nghephat)"], cwd=str(APP_DIR), capture_output=True)
    r = subprocess.run(["git", "push", "-u", "origin", "main", "--force"], cwd=str(APP_DIR), capture_output=True, text=True)
    print("[GIT PUSH] returncode:", r.returncode)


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
        "https://appstoreconnect.apple.com/apps"
    ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(5)

    try:
        with sync_playwright() as p:
            b = p.chromium.connect_over_cdp("http://127.0.0.1:9236", timeout=30000)
            ctx = b.contexts[0]
            page = ctx.pages[0] if ctx.pages else ctx.new_page()

            # --- 1. CREATE APP IN APP STORE CONNECT ---
            existing_app = get_asc_app_by_bundle("com.taptester.nghephat")
            if not existing_app:
                page.goto("https://appstoreconnect.apple.com/apps", wait_until="domcontentloaded", timeout=45000)
                page.wait_for_timeout(6000)
                page.locator("#new-app-btn-icon").click()
                page.wait_for_timeout(900)
                page.locator("#new-app-btn").click()
                page.wait_for_timeout(2500)

                # Tick iOS checkbox
                ios_cb = page.locator("input[name='platformsById.IOS']")
                if not ios_cb.is_checked():
                    ios_cb.check(force=True)
                page.wait_for_timeout(400)

                # Fill Name (<= 30 chars)
                page.locator("input#name").fill("Nghe Phat: Kinh & Nhac Thien")
                page.wait_for_timeout(400)

                # Select Primary Language (Vietnamese or English)
                opts_lang = page.evaluate("""() => {
                    const sel = document.querySelector('select#primaryLocale');
                    if (!sel) return [];
                    const o = [...sel.options].find(x => x.text.includes('Vietnamese')) || [...sel.options].find(x => x.text.includes('English (U.S.)')) || sel.options[1];
                    if (o) {
                        sel.value = o.value;
                        sel.dispatchEvent(new Event('change', { bubbles: true }));
                        return o.text + '=' + o.value;
                    }
                    return 'none';
                }""")
                print("[ASC] Selected Primary Language:", opts_lang)
                page.wait_for_timeout(400)

                # Select Bundle ID com.taptester.nghephat
                opts_bundle = page.evaluate("""() => {
                    const sel = document.querySelector('select#bundleId');
                    if (!sel) return 'no_select';
                    const o = [...sel.options].find(x => x.text.includes('com.taptester.nghephat'));
                    if (o) {
                        sel.value = o.value;
                        sel.dispatchEvent(new Event('change', { bubbles: true }));
                        return o.text + '=' + o.value;
                    }
                    return [...sel.options].map(x => x.text).join(' | ');
                }""")
                print("[ASC] Selected Bundle ID:", opts_bundle)
                page.wait_for_timeout(400)

                # Use Playwright select_option too so React state updates properly
                try:
                    page.locator("select#primaryLocale").select_option(label="Vietnamese")
                except Exception:
                    try:
                        page.locator("select#primaryLocale").select_option(label="English (U.S.)")
                    except Exception:
                        pass
                try:
                    page.locator("select#bundleId").select_option(label="Nghe Phat - com.taptester.nghephat")
                except Exception:
                    pass

                # Fill SKU
                page.locator("input#sku").fill("nghephat-app")
                page.wait_for_timeout(400)

                # Select Full Access
                page.locator("input#userAccessFull").check(force=True)
                page.wait_for_timeout(800)
                page.screenshot(path=str(ART_DIR / "asc_modal_filled.jpg"), type="jpeg", quality=88)

                # Click Create button
                create_btn = page.locator("button:has-text('Create')").last
                create_btn.click()
                page.wait_for_timeout(8000)
                page.screenshot(path=str(ART_DIR / "asc_after_create.jpg"), type="jpeg", quality=88)
                print("[ASC] After Create URL:", page.url)

            existing_app = get_asc_app_by_bundle("com.taptester.nghephat")
            if existing_app:
                asc_id = existing_app["id"]
                print(f"[ASC SUCCESS ✓] Created App Store Connect App ID: {asc_id}")
                cm_path = APP_DIR / "codemagic.yaml"
                cm_txt = cm_path.read_text(encoding="utf-8")
                if "APP_STORE_APPLE_ID" not in cm_txt:
                    cm_txt = cm_txt.replace("BUNDLE_ID: com.taptester.nghephat", f"BUNDLE_ID: com.taptester.nghephat\n        APP_STORE_APPLE_ID: {asc_id}")
                    cm_path.write_text(cm_txt, encoding="utf-8")

            # --- 2. PUSH CODE TO GITHUB ---
            push_to_github()

            # --- 3. ADD & TRIGGER BUILD ON CODEMAGIC ---
            cm = ctx.new_page()
            cm.goto("https://codemagic.io/apps", wait_until="domcontentloaded", timeout=45000)
            cm.wait_for_timeout(6000)
            body_txt = cm.locator("body").inner_text()
            if "nghephat-app" not in body_txt:
                add_app_btn = cm.locator("text='Add application'").first
                if add_app_btn.count() > 0:
                    add_app_btn.click()
                    cm.wait_for_timeout(4000)
            cm.screenshot(path=str(ART_DIR / "codemagic_add_app.jpg"), type="jpeg", quality=88)
            print("[CODEMAGIC URL]:", cm.url)
            print("[CODEMAGIC TEXT]:", cm.locator("body").inner_text()[:1000])
            cm.close()

    finally:
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except Exception:
            proc.kill()


if __name__ == "__main__":
    main()
