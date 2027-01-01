#!/usr/bin/env python3
"""Actual multilingual narrative detail cards, paragraphs and spoiler-safe chronicle previews."""
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
import os,json
root=Path(__file__).resolve().parents[1];out=Path(os.getenv('WEND_QA_SCREENSHOTS','/tmp/wend-rich-lore'));out.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root/'dist')));Thread(target=server.serve_forever,daemon=True).start()
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(headless=True,args=['--no-sandbox','--disable-webgl'],**({'executable_path':os.environ['WEND_CHROMIUM']} if os.getenv('WEND_CHROMIUM') else {}))
  for id,lang,w,h in [('psd-155','uk',1440,1100),('psd-155','ru',1440,1100),('psd-155','en',1440,1100),('psd-137','uk',1440,1100),('battlefield-bassena','uk',430,932),('psd-155','uk',430,932),('psd-142','uk',1440,1100),('psd-150','en',1440,1100),('psd-152','ru',1440,1100),('great-yanden-crossing','uk',430,932),('author-export-68','en',1440,1100)]:
   page=browser.new_page(viewport={'width':w,'height':h},reduced_motion='reduce');page.set_default_timeout(120000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   page.goto(f'http://127.0.0.1:{server.server_port}/?mode=2d&lang={lang}&entry={id}',wait_until='domcontentloaded');page.locator('#sceneLoading').wait_for(state='hidden');assert page.locator('.wend-world-render').get_attribute('data-flat-assets-ready')=='true';assert page.evaluate("Array.from(document.querySelectorAll('.wend-world-render img')).filter(i=>!i.hidden).every(i=>i.complete && i.naturalWidth>0)");text=page.locator('.record-text p');text.first.wait_for(state='visible');assert text.count()==2,(id,lang,text.count());assert sum(len(t.split()) for t in text.all_inner_texts())>=50;assert page.locator('.detail-facts dt').all_inner_texts() and not page.locator('.detail-facts').get_by_text('Вихідна мапа',exact=True).count();assert not errors,errors
   page.screenshot(path=str(out/f'{id}-{lang}-{w}.png'),timeout=120000);text.first.locator('..').screenshot(path=str(out/f'{id}-{lang}-{w}-description.png'),timeout=120000);print(id,lang,w,'2 narrative blocks',sum(len(t.split()) for t in text.all_inner_texts()),'words',flush=True);page.close()
  browser.close()
finally:server.shutdown();server.server_close()
