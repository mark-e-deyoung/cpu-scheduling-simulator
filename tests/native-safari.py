import json, threading, time
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait, Select
from selenium.webdriver.support import expected_conditions as EC
out=Path("evidence");out.mkdir(exist_ok=True)
report={"browser":"native Safari","status":"not qualified","checks":[]}
server=ThreadingHTTPServer(("127.0.0.1",0),SimpleHTTPRequestHandler)
threading.Thread(target=server.serve_forever,daemon=True).start()
driver=None
try:
    driver=webdriver.Safari()
    report["version"]=driver.capabilities.get("browserVersion")
    driver.set_window_size(1280,800)
    driver.get(f"http://127.0.0.1:{server.server_port}/index.html")
    wait=WebDriverWait(driver,15)
    def element(sel):
        return wait.until(EC.presence_of_element_located((By.CSS_SELECTOR,sel)))
    def click(sel):
        elem=wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR,sel)))
        elem.click()
    def tab(n): click(f'[data-tab="{n}"]')
    def level(n): click(f'[data-level="{n}"]')
    def fill(sel,value):
        e=element(sel);e.clear();e.send_keys(str(value));e.send_keys("\t")
    report["title"]=driver.title
    for levelnum in range(5):
        level(levelnum)
        for tabnum in range(4):
            tab(tabnum)
            assert element(f'[data-tab="{tabnum}"]').get_attribute("aria-selected")=="true"
            driver.save_screenshot(str(out/f"L{levelnum}-tab{tabnum}.png"))
    report["checks"].append("20 level/tab states")
    level(2);tab(0)
    for x in ["textbook","convoy","same","random"]:click(f'[data-preset="{x}"]')
    click("#resetBtn");click("#addBtn");click("#procList .del")
    fill("#quantum",3);fill("#csCost",2);click('#agingToggle [data-mode="on"]');click('#agingToggle [data-mode="off"]')
    tab(1)
    for algo in ["FCFS","SJF","SRTF","RR","PRIORITY"]:
        click(f'[data-algo="{algo}"]');click("#resetPlayBtn")
        if algo=="PRIORITY":click('#prioToggle [data-mode="p"]');click('#prioToggle [data-mode="np"]')
        for lang in ["java","python","pseudocode"]:Select(element("#codeLanguage")).select_by_value(lang)
        click("#stepNext");click("#stepPrev")
        click("#stepAuto");click("#resetPlayBtn")
        assert "Auto-step" in element("#stepAuto").text
    report["checks"].append("presets, process edits, settings, all algorithms/languages and stepping")
    level(4);tab(3);oracle=element("#oracleBox").text
    seq=next(x.split(": ",1)[1] for x in oracle.splitlines() if x.startswith("Expected tick sequence:"))
    fill("#diffInput",seq);click("#diffBtn");assert "Trace matches" in element("#diffBox").text
    fill("#diffInput","WRONG");click("#diffBtn");assert "First divergence" in element("#diffBox").text
    report["checks"].append("L4 oracle/diff exact and mismatch")
    report["status"]="native Safari exercised paths passed; not complete desktop/mobile qualification"
except Exception as exc:
    report["blocker"]=repr(exc)
    if driver:
        report["url"]=driver.current_url
        report["title"]=driver.title
        try: driver.save_screenshot(str(out/"failure.png"))
        except Exception: pass
    raise
finally:
    (out/"native-safari.json").write_text(json.dumps(report,indent=2))
    print(report)
    if driver: driver.quit()
    server.shutdown()
