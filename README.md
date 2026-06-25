# 🥗 Carbon Cycling Diet — 碳循環減肥系統

A web-based Carbon Cycling Diet tracker with a luxury dark-mode UI, built with vanilla HTML/CSS/JS frontend and Python stdlib HTTP server backend. **Zero external dependencies** — just `python3 server.py` and go.

## ✨ Features

- **碳循環排程** — 每週自動排班：多碳日（大吃大喝）、少碳日（正常飲食+）、無碳日（輕斷食）
- **三相記錄** — 早/午/晚三餐 + 運動量，即時追蹤
- **BMR 基礎代謝計算** — 根據個人設定自動計算每日目標
- **奢華深色模式 UI** — 金色 (#B8860B) + 深炭黑 (#121212)，玻璃擬態風格
- **Auto-save** — 1秒 debounce 自動儲存，無需手動按儲存
- **響應式設計** — 手機/桌面皆適用
- **零依賴** — 純 Python 標準庫，無需 pip install

## 🚀 Quick Start

```bash
# Clone and run — that's it
git clone https://github.com/s90061/carb-cycling-diet.git
cd carb-cycling-diet
python3 server.py

# Open in browser
# http://localhost:8085
```

Data directory (`data/`) and default settings are auto-created on first run.

### Custom Port

```bash
PORT=3000 python3 server.py
```

## 📁 Project Structure

```
├── server.py        # Python stdlib HTTP server (port 8085)
├── index.html       # Single-page frontend
├── app.js           # Frontend logic
├── style.css        # Luxury dark-mode styles
├── SKILL.md         # AI agent installation guide
├── data/            # Auto-created on first run
│   ├── settings.json  # BMR & weekly plan
│   ├── records.json   # Diet records
│   ├── foods.json     # Food database
│   └── theme.json     # Theme preference
└── .gitignore
```

## ⚙️ Configuration

Edit `data/settings.json` to customize:

- **`bmr`**: Your Basal Metabolic Rate (default: 1650 kcal)
- **`weeklyPlan`**: Per-day carbon/exercise schedule
  - Keys: 0=Mon, 1=Tue, ..., 6=Sun (Python `datetime.weekday()`)
  - Carbon levels: `多碳` (high carb) / `少碳` (low carb) / `無碳` (no carb)

## 🤖 AI Agent Installation

This repo includes a `SKILL.md` file that allows AI agents (e.g. Hermes, Claude, Codex) to automatically install and configure this application. Simply point your agent to this repository and it will handle the rest.

## 📄 License

MIT
