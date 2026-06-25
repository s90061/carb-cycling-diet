# 🥗 Carbon Cycling Diet — 碳循環減肥系統

A web-based Carbon Cycling Diet tracker with a luxury dark-mode UI, built with vanilla HTML/CSS/JS frontend and Python FastAPI backend.

## ✨ Features

- **碳循環排程** — 每週自動排班：多碳日（大吃大喝）、少碳日（正常飲食+）、無碳日（輕斷食）
- **三相記錄** — 早/午/晚三餐 + 運動量，即時追蹤
- **BMR 基礎代謝計算** — 根據個人設定自動計算每日目標
- **奢華深色模式 UI** — 金色 (#B8860B) + 深炭黑 (#121212)，玻璃擬態風格
- **Auto-save** — 1秒 debounce 自動儲存，無需手動按儲存
- **響應式設計** — 手機/桌面皆適用

## 🚀 Quick Start

```bash
# Install dependencies
pip install fastapi uvicorn

# Run the server
python3 server.py

# Open in browser
# http://localhost:8082
```

## 📁 Project Structure

```
├── server.py        # FastAPI backend (port 8082)
├── index.html        # Single-page frontend
├── app.js            # Frontend logic
├── style.css         # Luxury dark-mode styles
├── data/
│   ├── settings.json # User settings (BMR, weekly plan)
│   ├── records.json  # Diet records
│   ├── foods.json    # Food database
│   └── theme.json    # Theme configuration
└── .gitignore
```

## ⚙️ Configuration

Edit `data/settings.json` to customize:
- `bmr`: Your Basal Metabolic Rate
- `weeklyPlan`: Per-day carbon/exercise schedule (0=Sun, 6=Sat)

## 📄 License

MIT
