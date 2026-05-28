#!/usr/bin/env python3
"""
修復 app.js 中的所有非同步問題
"""

with open('/home/s90061/.hermes/carb_cycling_server/app.js', 'r', encoding='utf-8') as f:
    content = f.read()

# 1. 刪除第二個 DataStore 定義 (第 93-229 行)
# 找到第一個 DataStore 結束的位置（第 88 行）
# 找到第二個 DataStore 開始的位置
start_old = content.find("/* =======================\n DataStore (Local Storage)\n ======================= */")
if start_old != -1:
    # 找到 App Logic 的開始
    end_old = content.find("/* =======================\n App Logic\n ======================= */")
    if end_old != -1:
        content = content[:start_old] + content[end_old:]

# 2. 修復 initDailyView 中的 arrow function
content = content.replace(
    "dateInput.addEventListener('change', () => {\n  await loadForDate(dateInput.value);",
    "dateInput.addEventListener('change', async () => {\n  await loadForDate(dateInput.value);"
)

# 3. 修復 saveDailyRecord 為 async
content = content.replace(
    "function saveDailyRecord() {",
    "async function saveDailyRecord() {"
)

# 4. 修復 saveDailyRecord 中的 saveRecord 調用
content = content.replace(
    "DataStore.saveRecord(record);",
    "await DataStore.saveRecord(record);"
)

# 5. 修復 updateWeekSummary 為 async
content = content.replace(
    "function updateWeekSummary(dateStr) {",
    "async function updateWeekSummary(dateStr) {"
)

# 6. 修復 updateWeekSummary 中的 getRecords 調用
content = content.replace(
    "const records = await DataStore.getRecords();",
    "const records = await DataStore.getRecords();"
)

# 7. 修復 renderModalFoods 為 async
content = content.replace(
    "function renderModalFoods(filter = '') {",
    "async function renderModalFoods(filter = '') {"
)

# 8. 修復 initFoodsView 中的 addFood 調用
content = content.replace(
    "DataStore.addFood(name, kcal);",
    "await DataStore.addFood(name, kcal);"
)

# 9. 修復 initFoodsView 為 async
content = content.replace(
    "function initFoodsView() {",
    "async function initFoodsView() {"
)

# 10. 修復 deleteFoodItem 為 async
content = content.replace(
    "window.deleteFoodItem = function(id) {",
    "window.deleteFoodItem = async function(id) {"
)
content = content.replace(
    "DataStore.deleteFood(id);",
    "await DataStore.deleteFood(id);"
)

# 11. 修復 initSettingsView 為 async
content = content.replace(
    "function initSettingsView() {",
    "async function initSettingsView() {"
)

# 12. 修復 initSettingsView 中的 getSettings 調用
content = content.replace(
    "const s = DataStore.getSettings();",
    "const s = await DataStore.getSettings();"
)

# 13. 修復 initSettingsView 中的 saveSettings 調用
content = content.replace(
    "DataStore.saveSettings(s);",
    "await DataStore.saveSettings(s);"
)

# 14. 修復 initSettingsView 中的 loadForDate 調用
content = content.replace(
    "loadForDate($('record-date').value);",
    "await loadForDate($('record-date').value);"
)

# 15. 修復 DOMContentLoaded 中的 initFoodsView 調用
content = content.replace(
    "initFoodsView();",
    "await initFoodsView();"
)

# 16. 修復 DOMContentLoaded 中的 initSettingsView 調用
content = content.replace(
    "initSettingsView();",
    "await initSettingsView();"
)

with open('/home/s90061/.hermes/carb_cycling_server/app.js', 'w', encoding='utf-8') as f:
    f.write(content)

print("✅ 修復完成")

# 驗證
with open('/home/s90061/.hermes/carb_cycling_server/app.js', 'r', encoding='utf-8') as f:
    content = f.read()

checks = [
    ("只有一個 DataStore", content.count("const DataStore = {") == 1),
    ("async function saveDailyRecord", "async function saveDailyRecord()" in content),
    ("async function updateWeekSummary", "async function updateWeekSummary(" in content),
    ("async function renderModalFoods", "async function renderModalFoods(" in content),
    ("async function initFoodsView", "async function initFoodsView()" in content),
    ("async function initSettingsView", "async function initSettingsView()" in content),
    ("await DataStore.saveRecord", "await DataStore.saveRecord(record)" in content),
    ("await DataStore.addFood", "await DataStore.addFood(name, kcal)" in content),
    ("await DataStore.deleteFood", "await DataStore.deleteFood(id)" in content),
    ("await DataStore.saveSettings", "await DataStore.saveSettings(s)" in content),
]

print("\n驗證結果:")
for name, result in checks:
    status = "✅" if result else "❌"
    print(f"{status} {name}")
