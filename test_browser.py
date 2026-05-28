#!/usr/bin/env python3
"""
使用 Selenium 進行完整瀏覽器測試
"""
from selenium import webdriver
from selenium.webdriver.firefox.options import Options
from selenium.webdriver.firefox.service import Service
from selenium.common.exceptions import TimeoutException
import time

# 設定 Firefox 選項
options = Options()
options.add_argument('--headless')
options.add_argument('--no-sandbox')
options.add_argument('--disable-dev-shm-usage')
options.add_argument('--window-size=1920,1080')

print("=" * 70)
print("🔍 使用 Firefox 進行完整瀏覽器測試")
print("=" * 70)

try:
    # 啟動瀏覽器
    print("\n🚀 啟動 Firefox...")
    driver = webdriver.Firefox(options=options, service=Service())
    driver.set_page_load_timeout(30)
    
    # 訪問頁面
    url = "http://192.168.0.17:8085/"
    print(f"📥 訪問：{url}")
    driver.get(url)
    
    # 等待加載
    time.sleep(3)
    
    # 1. 檢查標題
    print("\n📋 檢查結果:")
    print(f"  頁面標題：{driver.title}")
    if "碳循環" in driver.title:
        print("  ✅ 標題正確")
    else:
        print("  ❌ 標題可能錯誤")
    
    # 2. 檢查 HTML 結構
    try:
        app_container = driver.find_element("css selector", ".app-container")
        print("  ✅ app-container 存在")
    except:
        print("  ❌ app-container 遺失")
    
    # 3. 檢查導航
    try:
        nav_brand = driver.find_element("css selector", ".nav-brand")
        print("  ✅ 導航列存在")
    except:
        print("  ❌ 導航列遺失")
    
    # 4. 檢查分頁
    tabs = {
        '每日記錄': 'view-daily',
        '儀表板': 'view-dashboard',
        '食物庫': 'view-foods',
        '設定': 'view-settings'
    }
    
    print("\n  分頁檢查:")
    for name, selector in tabs.items():
        try:
            tab = driver.find_element("css selector", f"[data-target='{selector}']")
            print(f"    ✅ {name} 分頁存在")
        except:
            print(f"    ❌ {name} 分頁遺失")
    
    # 5. 檢查本週計劃
    try:
        plan_tag = driver.find_element("css selector", "#plan-tag")
        plan_text = plan_tag.text
        print(f"\n  📊 本週計劃：{plan_text}")
        print("  ✅ 本週計劃正常顯示")
    except Exception as e:
        print(f"\n  ❌ 本週計劃顯示失敗：{str(e)}")
    
    # 6. 檢查是否有 JavaScript 錯誤
    logs = driver.get_log('browser')
    js_errors = [log for log in logs if log['level'] == 'SEVERE']
    if js_errors:
        print(f"\n  ⚠️  發現 {len(js_errors)} 個 JavaScript 錯誤:")
        for err in js_errors[:3]:
            print(f"    - {err['message'][:100]}")
    else:
        print("\n  ✅ 無 JavaScript 錯誤")
    
    # 7. 截圖
    driver.save_screenshot('/tmp/carb_cycle_test.png')
    print(f"\n  📸 截圖已儲存至：/tmp/carb_cycle_test.png")
    
    driver.quit()
    
    print("\n" + "=" * 70)
    print("✅ 測試完成！")
    print("=" * 70)
    
except Exception as e:
    print(f"\n❌ 測試失敗：{str(e)}")
    import traceback
    traceback.print_exc()
