#!/usr/bin/env python3
"""Actual production-browser regression gate for the Living Atlas.
Run npm run build first, then install requirements-smoke.txt and Chromium.
WEND_CHROMIUM can select an already installed compatible executable.
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import os
import csv
from collections import defaultdict
import sys
import struct
from urllib.parse import urlparse, parse_qs

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"
if not (DIST / "index.html").exists():
    sys.exit("Build the production atlas first: npm run build")

class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=str(DIST)))
thread = Thread(target=server.serve_forever, daemon=True)
thread.start()
URL = f"http://127.0.0.1:{server.server_port}/"
CHECKS = []
ERRORS = []

def check(condition, title):
    if not condition:
        raise AssertionError(title)
    CHECKS.append(title)
    print("PASS:", title, flush=True)

def watch(page, expected_no_webgl=False):
    page.on("pageerror", lambda e: ERRORS.append(str(e)))
    page.on("console", lambda e: ERRORS.append(e.text) if e.type == "error" and "favicon.ico" not in e.text and not (expected_no_webgl and ("Error creating WebGL context" in e.text or ("A WebGL context could not be created" in e.text and "disabled by enterprise policy or commandline switch" in e.text))) else None)
    page.on("response", lambda r: ERRORS.append(f"{r.status}: {r.url}") if r.status >= 400 and not r.url.endswith("favicon.ico") else None)
    page.set_default_timeout(180000)

def open_atlas(page, expected_no_webgl=False):
    watch(page, expected_no_webgl)
    page.goto(URL,wait_until="domcontentloaded",timeout=180000)
    page.locator("#sceneLoading").wait_for(state="hidden",timeout=180000)

def choose(page, choice):
    page.locator("#narrativeDialog .nar-choice[data-nar-target=" + choice + "]").click()

def find(page, name):
    page.locator("#searchInput").fill(name)
    page.locator(".search-result").filter(has_text=name).first.click()

def launch(p, software=True):
    args = ["--no-sandbox", "--disable-dev-shm-usage"]
    if software:
        args += ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
    else:
        args += ["--disable-webgl"]
    opts = {}
    if os.getenv("WEND_CHROMIUM"):
        opts["executable_path"] = os.environ["WEND_CHROMIUM"]
    return p.chromium.launch(headless=True, args=args, **opts)

try:
    with sync_playwright() as p:
        browser=launch(p)
        page=browser.new_page(viewport={"width":1280,"height":800},reduced_motion="reduce",accept_downloads=True)
        open_atlas(page)
        root=page.locator(".wend-world-render")
        page.wait_for_function("document.querySelector('.wend-world-render')?.dataset.terrain3d==='sculpted'")
        find(page, "Great Shira")
        page.locator("#openPhoto").click()
        check(page.locator("#photoBar").is_visible() and page.locator("#mapSection").evaluate("e=>e.getBoundingClientRect().width===innerWidth"), "Photography mode fills the viewport")
        page.locator("button[data-light=dusk]").click()
        page.locator("#photoLabels").click()
        check(root.locator(".wend-map-markers").is_hidden(), "Clean photograph hides every visible marker and label")
        page.wait_for_function("document.querySelector('.wend-world-render')?.dataset.settlementLights==='on'")
        check(root.get_attribute("data-settlement-lights")=="on","Physical settlement lights remain on after hiding labels")
        page.locator("#photoShare").click()
        link = page.locator("#photoLink").input_value()
        query = parse_qs(urlparse(link).query)
        check(query.get("entry")==["author-export-82"] and query.get("light")==["dusk"] and "angle" in query and query.get("labels")==["0"], "Share link records coordinates, angle, light, entry and labels")
        with page.expect_download(timeout=210000) as event:
            page.locator("#photoSave").click()
        downloaded = event.value.path()
        header = downloaded.read_bytes()[:24]
        check(header[:8]==b"\x89PNG\r\n\x1a\n" and struct.unpack(">II",header[16:24])[0]>=2000, "Actual high-resolution PNG can be downloaded")
        page.keyboard.press("Escape")
        check(page.locator("#photoBar").is_hidden(), "Leaving photo mode restores the atlas")
        # A share link must also work in a genuinely new visitor's browser.
        # A fresh renderer prevents software-WebGL resource contention from the
        # previous high-resolution export and the many model inspections.
        browser.close()
        browser = launch(p)
        page = browser.new_page(viewport={"width": 1280, "height": 800},reduced_motion="reduce",accept_downloads=True)
        watch(page)
        page.goto(link,wait_until="domcontentloaded",timeout=180000)
        page.locator("#sceneLoading").wait_for(state="hidden",timeout=180000)
        page.wait_for_function("document.querySelector('.detail-head h1')?.textContent==='Great Shira'")
        check(page.locator("button[data-light=dusk]").get_attribute("aria-pressed")=="true" and page.locator("#mapFrame").get_attribute("data-mode")=="3d", "Deep link restores the selected record and lighting")
        check(not ERRORS,"Fresh photo and share-link browser has no errors: "+repr(ERRORS))
        browser.close()
        print(f"ALL {len(CHECKS)} PHOTO AND DEEP LINK CHECKS PASSED",flush=True)
finally:
    server.shutdown()
