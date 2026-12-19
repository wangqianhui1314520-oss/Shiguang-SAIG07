"""Offline UI regression, scored against held-out synthetic variations only."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import csv,time
root=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
 b=p.chromium.launch(channel='chrome',headless=True)
 page=b.new_page(viewport={'width':1450,'height':920})
 page.set_default_timeout(5000)
 page.on('pageerror',lambda e:print('ERROR',str(e)))
 page.goto('http://127.0.0.1:19007/')
 def snap(k):
  page.wait_for_timeout(100)
  page.screenshot(path=str(root/'docs/screens'/(k+'.png')))
 L=page.locator
 L('article').first.wait_for()
 snap('01-检索与点位')
 L('#batch').click();snap('02-现场换图');L('#cancel').click()
 L('#example').select_option(index=1);snap('03-外观候选')
 L('article img').first.click();snap('04-局部复核');L('#check').click()
 for i in range(1,4): L('.tick').nth(i).click()
 snap('05-时间线')
 with page.expect_download() as df:L('#export').click()
 ts=[a.split(',')[3] for a in Path(df.value.path()).read_text(encoding='utf-8-sig').splitlines()[1:]]
 assert len(ts)==4 and ts==sorted(ts)
 results=[]
 for seed in [1,21,57]:
  page.evaluate('s=>prepare(sampleSet(s))',seed)
  for k in range(6):
   t=time.perf_counter()
   L('#example').select_option(index=k)
   n=page.evaluate('k=>rank.slice(0,4).filter(a=>a.truth===k).length',k)
   results.append([seed,k,n,4,round(1000*(time.perf_counter()-t),1)])
 with (root/'docs/results.csv').open('w',encoding='utf-8-sig',newline='') as f:
  writer=csv.writer(f);writer.writerow(['seed','target','retrieved@4','truth','wall_ms']);writer.writerows(results)
 print(results)
 print('PASS map export',ts,'recall@4',sum(r[2] for r in results),'/72','max ms',max(r[-1] for r in results))
 b.close()
