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
        browser = launch(p)
        page = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
        open_atlas(page)
        root = page.locator(".wend-world-render")
        page.wait_for_function("document.querySelector('.wend-world-render')?.dataset.sceneMode === '3d'")
        check(page.locator("#mode3d").is_enabled(), "Actual WebGL relief is available")
        check(root.get_attribute("data-terrain-shadows")=="heightfield" and root.get_attribute("data-terrain-shadow-steps")=="8", "Terrain shadows use the actual relief heightfield")
        check(int(root.get_attribute("data-volumetric-clouds") or 0) > 0, "Volumetric clouds initialized")
        check(root.get_attribute("data-crests") == "13", "Thirteen exact heraldic models initialized")
        check(int(root.get_attribute("data-roads") or 0) > 0, "Separate terrain-following road meshes initialized")
        check(root.get_attribute("data-caravans") == "12", "Twelve traced caravan routes initialized")
        check(root.get_attribute("data-bridges") == "9", "Nine actual road-water crossing miniatures initialized")
        check(root.get_attribute("data-boundary-segments")=="872", "873 source dots form 872 real terrain-following boundary segments")
        check(root.get_attribute("data-terrain-materials")=="3", "Three original detail textures loaded into the relief shader")
        page.wait_for_function("Number(document.querySelector('.wend-world-render')?.dataset.visibleWakes)>0")
        check(int(root.get_attribute("data-visible-wakes") or 0)>0, "Ships carry actual animated foam wake meshes")
        page.wait_for_function("Number(document.querySelector('.wend-world-render')?.dataset.renderFps)>0")
        check(int(root.get_attribute("data-render-triangles") or 0)>10000 and int(root.get_attribute("data-render-calls") or 0)>0, "Frame pacing exposes measured renderer statistics")
        check(int(root.get_attribute("data-field-plots") or 0)>15 and int(root.get_attribute("data-rock-outcrops") or 0)>30, "Cultivated landscape plots and mountain outcrops are actual 3D detail")
        check(int(root.get_attribute("data-rivers") or 0) > 0, "Sparse animated river geometry uses the source geography")
        page.locator("#openLayers").click()
        page.locator("button[data-graphics=low]").click()
        check(root.get_attribute("data-graphics") == "low" and float(root.get_attribute("data-pixel-ratio")) <= .75 and root.get_attribute("data-terrain-shadow-steps")=="4", "Economy graphics selects a lower actual renderer resolution")
        page.locator("button[data-graphics=high]").click()
        check(root.get_attribute("data-graphics") == "high" and float(root.get_attribute("data-pixel-ratio")) >= 1. and root.get_attribute("data-terrain-shadow-steps")=="8", "High graphics restores renderer resolution")
        page.locator("#closeLayers").click()
        page.locator("button[data-light=night]").click()
        check(page.locator("button[data-light=night]").get_attribute("aria-pressed") == "true", "Night lighting selectable")
        page.locator("#mode2d").click()
        check(root.get_attribute("data-rivers") == "0" and root.get_attribute("data-roads") == "0" and root.get_attribute("data-boundary-segments")=="0", "The native 2D mode hides its separate 3D surfaces")
        check(page.locator("#lightSwitch").is_hidden(), "Lighting does not alter the separate 2D mode")
        page.locator("#mode3d").click()
        check(page.locator("button[data-light=night]").get_attribute("aria-pressed") == "true", "Returning to 3D restores lighting preference")
        find(page, "Eskop")
        check(page.locator(".detail-head h1").inner_text() == "Eskop", "Search and real place record")
        page.wait_for_function("Number(document.querySelector('.wend-world-render')?.dataset.visibleFields)>0")
        check(int(root.get_attribute("data-visible-fields") or 0)>0, "Local rural field geometry appears when approaching the map")
        navigator=page.locator(".world-navigator")
        check(navigator.locator(".navigator-body").is_visible() and navigator.locator(".navigator-footprint").get_attribute("points").count(" ")==3, "World navigator projects the four actual map camera corners")
        page.locator("#openLayers").click()
        page.locator("[data-layer=weather]").click()
        page.locator("#closeLayers").click()
        page.wait_for_function("Number(document.querySelector('.wend-world-render')?.dataset.weatherParticles)>0")
        check(root.get_attribute("data-weather") in ["snow","rain","dust","pollen"], "Actual local 3D weather responds to the registered regional climate")
        page.locator("#openLayers").click()
        page.locator("[data-layer=weather]").click()
        page.locator("#closeLayers").click()
        page.wait_for_function("document.querySelector('.wend-world-render')?.dataset.weatherParticles==='0'")
        check(root.get_attribute("data-weather-particles")=="0", "Weather can be disabled independently")

        page.locator("#openLayers").click()
        page.locator("button[data-layer=borders]").click()
        check(root.get_attribute("data-boundary-segments")=="0", "Boundary meshes follow the independent borders toggle")
        page.locator("button[data-layer=borders]").click()
        check(root.get_attribute("data-boundary-segments")=="872", "Boundary meshes restore without changing 2D source")
        page.locator("#closeLayers").click()
        page.wait_for_function("Number(document.querySelector('.wend-world-render')?.dataset.visibleBridges) > 0")
        check(int(root.get_attribute("data-visible-bridges") or 0) > 0, "Crossing miniatures appear near the selected region")
        page.wait_for_function("Number(document.querySelector('.wend-world-render')?.dataset.visibleCaravans) > 0")
        check(int(root.get_attribute("data-visible-caravans") or 0) > 0, "Articulated horse and wagon models appear in region")
        previous = root.get_attribute("data-caravan-sample")
        page.emulate_media(reduced_motion="no-preference")
        page.wait_for_function("prev => {const sample=document.querySelector('.wend-world-render')?.dataset.caravanSample;return sample && sample!==prev}", arg=previous)
        check(root.get_attribute("data-caravan-sample") != previous, "Actual 3D wagon position advances along the road")
        page.emulate_media(reduced_motion="reduce")
        page.locator("#openLayers").click()
        page.locator("button[data-layer=caravans]").click()
        page.wait_for_function("document.querySelector('.wend-world-render')?.dataset.visibleCaravans === '0'")
        check(root.get_attribute("data-visible-caravans") == "0", "Caravan animation layer can be hidden independently")
        page.locator("button[data-layer=caravans]").click()
        page.locator("button[data-layer=roads]").click()
        page.wait_for_function("document.querySelector('.wend-world-render')?.dataset.visibleBridges === '0'")
        check(root.get_attribute("data-visible-bridges") == "0" and root.get_attribute("data-roads") == "0", "Disabling roads hides the road meshes and bridges")
        page.locator("button[data-layer=roads]").click()
        page.locator("#closeLayers").click()
        page.locator("[data-action=model-focus]").click()
        dialog = page.locator("dialog.model-viewer")
        dialog.wait_for(state="visible")
        check(dialog.locator("canvas").count() == 1 and dialog.locator(".model-render-error").is_hidden(), "3D model inspector renders")
        check(dialog.locator("[data-model-action=motion]").is_visible(), "Eskop's mill animation can be controlled")
        page.keyboard.press("Escape")
        dialog.wait_for(state="hidden")
        for name, archetype in [("Vigerval","tall-gothic-city"),("Seismit","seismit-trade-city"),("Metronus","metronus-terraces"),("Karve Lattun","karve-harbor")]:
            find(page,name)
            page.locator("[data-action=model-focus]").click()
            dialog.wait_for(state="visible")
            canvas=dialog.locator("canvas")
            canvas.wait_for(state="visible")
            check(dialog.locator("#modelTitle").inner_text()==name and canvas.get_attribute("data-archetype")==archetype and int(canvas.get_attribute("data-triangles"))>5000 and dialog.locator(".model-render-error").is_hidden(), name+" has its own detailed, real 3D geometry")
            if os.getenv("WEND_QA_SCREENSHOTS"):
                folder=Path(os.environ["WEND_QA_SCREENSHOTS"])
                folder.mkdir(parents=True,exist_ok=True)
                page.wait_for_timeout(700)
                page.screenshot(path=str(folder/(name.lower().replace(" ","-")+".png")))
            page.keyboard.press("Escape")
            dialog.wait_for(state="hidden")
        page.locator("#brand").click()
        page.locator("[data-action=collection]").click()
        dialog.wait_for(state="visible")
        check(dialog.locator("[data-life-id]").count() == 11, "Eleven live model studies in the collection")
        dialog.locator("[data-life-id=covered-wagon]").click()
        dialog.locator("canvas").wait_for(state="visible")
        check(dialog.locator("#modelTitle").inner_text() == "Covered merchant wagon" and dialog.locator(".model-render-error").is_hidden(), "Covered wagon is a real interactive 3D study")
        dialog.locator("[data-life-id=cargo-wagon]").click()
        dialog.locator("canvas").wait_for(state="visible")
        check(dialog.locator("#modelTitle").inner_text() == "Open cargo wagon" and dialog.locator("[data-model-action=motion]").is_visible(), "Cargo wagon has independent movement controls")
        page.keyboard.press("Escape")
        dialog.wait_for(state="hidden")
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
        find(page, "What the stone cannot say")
        narrative = page.locator("#narrativeDialog")
        narrative.wait_for(state="visible")
        choose(page, "begin-a")
        choose(page, "cross-to-b")
        choose(page, "synthesis-a")
        check(narrative.locator(".nar-choice[data-nar-target=synthesis-complete]").is_visible(), "Dual evidence unlocks narrative conclusion")
        choose(page, "synthesis-complete")
        check(narrative.locator(".nar-ending").is_visible(), "Branched dialogue completes")
        page.keyboard.press("Escape")
        narrative.wait_for(state="hidden")
        check(not ERRORS, "No JavaScript, WebGL shader or missing-resource errors: "+repr(ERRORS))
        browser.close()

        fallback = launch(p, software=False)
        sound_page = fallback.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
        # Instrument native Web Audio for this test only, without changing the production app.
        sound_page.add_init_script("""(()=>{const Native=window.AudioContext;window.__atlasSoundProbe={decoded:[],started:0,contexts:[]};window.AudioContext=class extends Native{constructor(...a){super(...a);window.__atlasSoundProbe.contexts.push(this)}decodeAudioData(...a){return super.decodeAudioData(...a).then(x=>{window.__atlasSoundProbe.decoded.push(x.duration);return x})}createBufferSource(){const s=super.createBufferSource(),start=s.start.bind(s);s.start=(...a)=>{window.__atlasSoundProbe.started++;return start(...a)};return s}}})()""")
        open_atlas(sound_page, expected_no_webgl=True)
        sound_page.locator("#openSound").click()
        sound_page.locator("#volume").fill("0")
        sound_page.locator("#soundToggle").click()
        sound_page.wait_for_function("window.__atlasSoundProbe.decoded.length>=2&&window.__atlasSoundProbe.started>=2")
        check(sound_page.evaluate("window.__atlasSoundProbe.contexts[0].state==='running'") and sound_page.locator("#soundError").is_hidden(), "Music and region audio really decode and start in native Web Audio")
        sound_page.locator("#musicToggle").click()
        check(sound_page.locator("#musicToggle").get_attribute("aria-checked")=="false" and sound_page.locator("#natureToggle").get_attribute("aria-checked")=="true", "Music and nature can be switched independently")
        sound_page.locator("#natureToggle").click()
        sound_page.locator("#soundToggle").click()
        check(sound_page.locator("#soundToggle").get_attribute("aria-checked")=="false", "Master sound can be turned off")
        sound_page.close()
        mobile = fallback.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, reduced_motion="reduce")
        open_atlas(mobile, expected_no_webgl=True)
        check(mobile.locator("#mode3d").is_disabled(), "No-WebGL fallback remains usable")
        nav=mobile.locator(".world-navigator")
        check(nav.locator(".navigator-body").is_hidden(), "Navigator stays compact initially on mobile")
        nav.locator("#navigatorToggle").click()
        nav.locator(".navigator-map").click(position={"x":90,"y":40})
        mobile.wait_for_function("Number(document.querySelector('.world-navigator')?.dataset.zoom)>=2.2")
        check(nav.locator(".navigator-map").evaluate("e=>e.getBoundingClientRect().right<=innerWidth"), "Mobile navigator travels using the exact original chart")
        nav.locator("#navigatorToggle").click()

        mobile.locator("#openPhoto").click()
        check(mobile.locator("#photoBar").is_visible() and mobile.evaluate("document.body.scrollWidth===innerWidth"), "Mobile fallback photography mode fits")
        with mobile.expect_download(timeout=90000) as fallback_image:
            mobile.locator("#photoSave").click()
        check(fallback_image.value.path().read_bytes()[:8]==b"\x89PNG\r\n\x1a\n", "Original illustrated chart exports without WebGL")
        mobile.locator("#photoClose").click()
        mobile.locator("#mobileOpen").click()
        mobile.locator("[data-action=illustrated]").click()
        check(mobile.locator(".gallery-card").count() == 53, "All 53 distinct paintings accessible")
        mobile.locator(".gallery-card").filter(has_text="Kerrot").click()
        art = mobile.locator("dialog.art-lightbox")
        art.wait_for(state="visible")
        check(art.locator("#artLightboxTitle").inner_text() == "Kerrot", "Full-size art viewer on mobile")
        check(art.evaluate("e=>e.scrollWidth<=e.clientWidth+2"), "No horizontal overflow in the mobile viewer")
        mobile.keyboard.press("Escape")
        for name, file in [("Helziver", "helziver.webp"), ("Rifus", "rifus.webp"), ("Metronus", "metronus.webp")]:
            mobile.locator(".gallery-card").filter(has_text=name).click()
            art.wait_for(state="visible")
            mobile.wait_for_function("document.querySelector('.art-lightbox-figure img')?.complete && document.querySelector('.art-lightbox-figure img')?.naturalWidth>1000")
            check(art.locator("#artLightboxTitle").inner_text()==name and art.locator(".art-lightbox-figure img").get_attribute("src").endswith(file), name+" opens its own original full-resolution painting")
            mobile.keyboard.press("Escape")
        mobile.locator("[data-action=art-index]").click()
        gallery=mobile.locator("dialog.art-index-dialog")
        gallery.wait_for(state="visible")
        check(gallery.locator(".gallery-full-card").count()==53 and gallery.evaluate("e=>e.scrollWidth<=e.clientWidth+2"), "Full illustrated gallery fits mobile and displays 53 paintings")
        gallery.locator("[data-gallery-filter=realms]").click()
        check(gallery.locator(".gallery-full-card").count()==13, "Gallery filters the thirteen sovereign realms")
        gallery.locator("[data-gallery-filter=all]").click()
        gallery.locator("#artIndexSearch").fill("Rata")
        check(gallery.locator(".gallery-full-card").count()>0 and gallery.locator(".gallery-full-card").count()<53, "Gallery search narrows by place name")
        gallery.locator(".gallery-full-card").first.click()
        art.wait_for(state="visible")
        mobile.keyboard.press("Escape")
        check(gallery.is_visible() and not art.is_visible(), "Nested art viewer returns to its filtered gallery")
        gallery.locator("[data-gallery-lang=uk]").click()
        check(gallery.locator("#artIndexTitle").inner_text()=="Мальований світ", "Full gallery switches to Ukrainian live")
        gallery.locator("[data-gallery-lang=en]").click()
        gallery.locator("[data-gallery-action=close]").click()
        mobile.locator("[data-tab=chronicles]").click()
        mobile.locator("[data-action=chronology]").click()
        archive=mobile.locator("dialog.chronology-dialog")
        archive.wait_for(state="visible")
        check(archive.locator(".archive-card").count()==17 and archive.locator(".archive-person").count()==7, "Archive groups historical records and seven documented people without spoilers")
        check(archive.evaluate("e=>e.scrollWidth<=e.clientWidth+2"), "Chronology dialog fits mobile")
        archive.locator("[data-archive-action=spoilers]").click()
        check(archive.locator(".archive-card").count()==20 and archive.locator(".archive-person-spoiler").count()>0, "Archive reveals the protected histories only on request")
        archive.locator("[data-archive-action=spoilers]").click()
        archive.locator("[data-archive-group=people]").click()
        archive.locator("#history-person-torhen-sigrid [data-archive-entry=psd-173]").click()
        check(not archive.is_visible() and mobile.locator("#panelContent h1").inner_text()=="Karve Lattun", "Historical figure links lead to the corresponding map record")
        mobile.locator("#searchInput").fill("Torhen Sigrid")
        mobile.locator(".search-result").filter(has_text="Torhen Sigrid").first.click()
        archive.wait_for(state="visible")
        check(archive.locator("#history-person-torhen-sigrid").evaluate("e=>document.activeElement===e"), "Historical people are searchable and open directly at their archive dossier")
        archive.locator("#history-person-torhen-sigrid [data-archive-entry=psd-173]").click()
        check(mobile.locator("[data-person=torhen-sigrid]").count()==1, "Related map records link back to historical figures")
        mobile.locator("#searchInput").fill("Harmaront")
        mobile.locator(".search-result").filter(has_text="Pantheon of the High Ones").first.click()
        divine=mobile.locator("dialog.pantheon-dialog")
        divine.wait_for(state="visible")
        check(divine.locator(".divine-text h3").inner_text()=="Harmaront", "Pantheon entries accessible from search")
        divine.locator("[data-divine-action=back]").click()
        check(divine.locator(".divine-card").count()==6, "Six High Ones in the selected allegiance")
        divine.locator("[data-divine-group=dark]").click()
        divine.locator("[data-divine-id=haavil]").click()
        check(divine.locator(".divine-spoiler").inner_text().startswith("Historical spoiler"), "Pantheon preserves the historical spoiler gate")
        divine.locator("[data-divine-action=web]").click()
        check(divine.locator(".divine-node").count()==18 and divine.locator(".divine-edge").count()==10, "Interactive relations graph has eighteen deities and ten attested links")
        check(divine.evaluate("e=>e.scrollWidth<=e.clientWidth+2"), "Relations graph stays inside mobile dialog")
        divine.locator("[data-divine-graph-focus=laafel]").click()
        check(divine.locator(".divine-relation-card").count()==3 and divine.locator("[data-divine-relation=iovl-laafel-restoration]").count()==1, "Laafel's three directed relationships remain distinct")
        divine.locator("[data-divine-action=web-notes]").click()
        divine.locator("[data-divine-id=laafel]").click()
        check(divine.locator(".divine-text h3").inner_text()=="Laafel", "Relations web opens the approved full portrait")
        divine.locator("[data-divine-action=back]").click()
        check(divine.locator("[data-divine-graph-focus=laafel]").get_attribute("aria-pressed")=="true", "Back to relations retains the selected deity")
        divine.locator("[data-divine-graph-focus='group:dark']").click()
        check(divine.locator(".divine-relation-card").count()==3, "Allegiance attitudes are not inflated into personal links")
        divine.locator("[data-divine-graph-focus=hel-naren]").click()
        check(divine.locator(".divine-web-empty").is_visible(), "Unknown named relationships are explicitly distinguished")
        divine.locator("[data-divine-lang=uk]").click()
        check("джерелах" in divine.locator(".divine-web-empty").inner_text(), "Relations graph is localized in Ukrainian")
        mobile.keyboard.press("Escape")
        find(mobile,"A lantern in the snow")
        mobile.locator("#narrativeDialog").wait_for(state="visible")
        for option in ["ask-guide","faith-wait","wait-hall","shared-shelter"]:
            choose(mobile,option)
        check(mobile.locator("#narrativeDialog .nar-ending").is_visible(), "New northern role-play vignette reaches its gated ending on mobile")
        mobile.keyboard.press("Escape")
        mobile.goto(URL + "flow/?story=shtirn-stone-and-thread")
        mobile.locator("button[data-choice=begin-b]").click()
        mobile.locator("button[data-choice=conclude-b]").click()
        check(mobile.locator("button[data-choice=synthesis-complete]").is_disabled(), "Flow simulator blocks insufficient evidence")
        mobile.locator("button[data-graph-zoom=fit]").click()
        check(mobile.evaluate("document.body.scrollWidth===innerWidth"), "Graph fit maintains mobile layout")
        mobile.goto(URL+"flow/?story=helziver-lantern&lang=en")
        mobile.locator(".qa-cases summary").click()
        check(mobile.locator("[data-test-case]").count()==12 and mobile.evaluate("document.body.scrollWidth===innerWidth"), "All twelve northern test paths fit the mobile flow explorer")
        # Real replay of every enumerated test case, rather than merely checking static JSON.
        flow = fallback.new_page(viewport={"width": 1440, "height": 900}, reduced_motion="reduce",accept_downloads=True)
        watch(flow, expected_no_webgl=True)
        flow.goto(URL+"flow/?story=helziver-lantern&lang=en")
        flow.locator("#graphTitle").wait_for(state="visible")
        flow.wait_for_function("document.querySelector('#graphTitle')?.textContent==='A lantern in the snow'")
        flow.locator("#spoilers").check()
        with flow.expect_download() as event:
            flow.locator("#downloadMatrix").click()
        with event.value.path().open(encoding="utf-8-sig",newline="") as f:
            rows=list(csv.DictReader(f))
        cases=defaultdict(list)
        for row in rows: cases[row["conversation_id"]].append(row)
        check(len(cases)==18 and len(rows)==92, "Exported matrix contains 92 complete paths from all 18 stories")
        for story, expected in cases.items():
            flow.locator("[data-story="+story+"]").click()
            if flow.locator(".qa-cases").evaluate("e=>!e.open"): flow.locator(".qa-cases summary").click()
            assert flow.locator("[data-test-case]").count()==len(expected) and flow.locator(".qa-truncated").count()==0
            for c in expected:
                flow.locator("[data-test-case='"+str(int(c["case_id"])-1)+"']").click()
                assert flow.locator("#status").inner_text()==story+" · "+c["expected_ending"],c
                assert flow.locator("#pathTrail ol li").count()==len(c["choice_sequence"].split(" > ")),c
                assert flow.locator("#discoveries .flag").count()==len([v for v in c["expected_flags"].split(";") if v]),c
                assert flow.locator("#discoveries ul li").count()==len([v for v in c["expected_discoveries"].split(";") if v]),c
        check(True, "Every exported path replays to its actual ending, flags and discoveries")
        flow.locator("[data-story=helziver-lantern]").click()
        for choice_id in ["ask-guide","faith-wait","wait-hall","shared-shelter"]:
            flow.locator("[data-choice="+choice_id+"]").click()
        flow.locator("[data-undo-choice]").click()
        check(flow.locator("#status").inner_text().endswith("hall-after") and flow.locator("[data-choice=shared-shelter]").is_enabled(), "Undo restores the correct checkpoint and condition flags")
        flow.locator("#spoilers").uncheck()
        with flow.expect_download() as event:
            flow.locator("#downloadMatrix").click()
        with event.value.path().open(encoding="utf-8-sig",newline="") as f:
            safe_rows=list(csv.DictReader(f))
        check(len(safe_rows)<92 and all(r["conversation_id"]!="bassena-banners-of-liton" for r in safe_rows), "Narrative QA export respects spoiler visibility")
        flow.locator("#spoilers").uncheck()
        flow.locator('[data-story="union-three-voices"]').click()
        flow.locator("#openDraft").click()
        draft=flow.locator(".draft-dialog")
        original=draft.locator("[data-draft-field=body-en]").input_value()
        draft.locator("[data-draft-field=body-en]").fill("Temporary local QA edit.")
        draft.locator("[data-draft-action=ending]").click()
        draft.locator("[data-draft-field=choice-2-en]").fill("Test the added ending")
        draft.locator("#draftNode").select_option("draft-ending-1")
        draft.locator("[data-draft-field=body-en]").fill("A separate test ending.")
        draft.locator("#applyDraft").click()
        check(flow.locator("#draftStatus").inner_text()=="LOCAL DRAFT", "Local draft editor modifies a copy, not the published narrative")
        flow.locator("[data-choice=draft-choice-1]").click()
        check("A separate test ending." in flow.locator("#simulation").inner_text(), "Added local branch is immediately playable")
        with flow.expect_download() as draft_download:
            flow.locator("#downloadDraft").click()
        import json
        draft_file=json.loads(draft_download.value.path().read_text())
        check(draft_file["format"]=="WEND-local-dialogue-draft" and any(x["ending"]=="draft-ending-1" for x in draft_file["qa"]["cases"]), "Draft JSON includes the real authored structure and derived QA path")
        with flow.expect_download() as original_download:
            flow.locator("#downloadGraph").click()
        original_file=json.loads(original_download.value.path().read_text())
        check(original_file["conversations"][0]["nodes"][0]["body"]["en"]==original, "Canonical export remains unmodified after drafting")
        flow.locator("#discardDraft").click()
        check(original in flow.locator("#simulation").inner_text(), "Discard restores the exact original dialogue")
        flow.close()
        check(not ERRORS, "Mobile and fallback render without errors: "+repr(ERRORS))
        fallback.close()
    print(f"ALL {len(CHECKS)} BROWSER CHECKS PASSED", flush=True)
finally:
    server.shutdown()
    server.server_close()
    thread.join(timeout=5)
