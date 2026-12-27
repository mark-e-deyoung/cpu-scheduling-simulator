import json
from pathlib import Path
from selenium import webdriver
from selenium.webdriver.common.by import By
out=Path("evidence");out.mkdir(exist_ok=True)
report={"browser":"native Safari","status":"not qualified"}
driver=None
try:
    driver=webdriver.Safari()
    report["version"]=driver.capabilities.get("browserVersion")
    driver.get(Path("index.html").resolve().as_uri())
    for level in range(5):
        driver.find_element(By.CSS_SELECTOR,f'[data-level="{level}"]').click()
        for tab in range(4):
            driver.find_element(By.CSS_SELECTOR,f'[data-tab="{tab}"]').click()
            assert driver.find_element(By.CSS_SELECTOR,f'[data-tab="{tab}"]').get_attribute("aria-selected")=="true"
            driver.save_screenshot(str(out/f"L{level}-tab{tab}.png"))
    report["status"]="native navigation smoke passed; full interface not qualified"
except Exception as exc:
    report["blocker"]=str(exc)
    raise
finally:
    (out/"native-safari.json").write_text(json.dumps(report,indent=2))
    print(report)
    if driver: driver.quit()
