---
name: carb-cycling-diet
version: 1.0.0
description: Install and set up the Carbon Cycling Diet (碳循環減肥) tracker — clone from GitHub, initialize data, and launch the server.
triggers:
  - carb cycling
  - 碳循環
  - carbon diet
  - 減肥追蹤
  - diet tracker install
---

# Carb Cycling Diet — Installation Skill

## Overview

Carbon Cycling Diet (碳循環減肥系統) is a web-based diet tracker with a luxury dark-mode UI. Built with vanilla HTML/CSS/JS frontend + Python stdlib HTTP server backend. Zero external Python dependencies.

**Repository:** `https://github.com/s90061/carb-cycling-diet`

## Architecture

- **Frontend:** Single-page app (`index.html` + `app.js` + `style.css`)
- **Backend:** Pure Python stdlib `http.server` — no pip install needed
- **Data:** JSON files in `data/` directory (auto-created on first run)
- **Port:** Default `8085` (configurable via `PORT` env var or in `server.py`)

## Installation Steps

### 1. Clone the repository

```bash
git clone https://github.com/s90061/carb-cycling-diet.git
cd carb-cycling-diet
```

### 2. Launch the server

```bash
python3 server.py
```

That's it. The server auto-creates `data/` and seeds default files on first run.

Open browser → `http://localhost:8085`

### 3. (Optional) Customize BMR & weekly plan

Edit `data/settings.json` after first run:

```json
{
  "bmr": 1650,
  "weeklyPlan": {
    "0": {"carbon": "多碳", "diet": "大吃大喝", "exercise_desc": "10KM↑"},
    "1": {"carbon": "少碳", "diet": "正常飲食+", "exercise_desc": "5KM+TRX"},
    "2": {"carbon": "少碳", "diet": "正常飲食+", "exercise_desc": "5KM"},
    "3": {"carbon": "無碳", "diet": "輕斷食", "exercise_desc": "0KM"},
    "4": {"carbon": "多碳", "diet": "大吃大喝", "exercise_desc": "10KM↑"},
    "5": {"carbon": "少碳", "diet": "正常飲食+", "exercise_desc": "5KM"},
    "6": {"carbon": "無碳", "diet": "輕斷食", "exercise_desc": "0KM"}
  }
}
```

- `bmr`: Your Basal Metabolic Rate (kcal/day)
- Weekly plan keys: **0=Mon, 6=Sun** (Python `datetime.weekday()`)
- Carbon levels: `多碳` (high carb) / `少碳` (low carb) / `無碳` (no carb)

### 4. (Optional) Change port

```bash
PORT=3000 python3 server.py
```

### 5. (Optional) Run as systemd service

```bash
cat > ~/.config/systemd/user/carb-cycling-diet.service << EOF
[Unit]
Description=Carbon Cycling Diet Server
After=network.target

[Service]
Type=simple
WorkingDirectory=$(pwd)
ExecStart=/usr/bin/python3 server.py
Restart=always
RestartSec=5

[Install]
WantedBy=default.target
EOF

systemctl --user daemon-reload
systemctl --user enable --now carb-cycling-diet
```

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/records` | Get all diet records |
| POST | `/api/records` | Upsert a diet record (by date) |
| POST | `/api/records/delete` | Delete record by date |
| GET | `/api/foods` | Get food database |
| POST | `/api/foods` | Add/update food |
| POST | `/api/foods/delete` | Delete food by ID |
| GET | `/api/settings` | Get settings |
| POST | `/api/settings` | Update settings |
| GET | `/api/theme` | Get theme |
| POST | `/api/theme` | Update theme |

## Verification

```bash
curl -s http://localhost:8085/api/settings | python3 -m json.tool
```

## Pitfalls

- **No pip dependencies** — the server uses Python stdlib only (`http.server`, `json`, `os`). No `pip install` needed.
- **Weekday mapping** — `weeklyPlan` keys use Python `datetime.weekday()`: 0=Mon, 6=Sun. NOT 0=Sun.
- **Port conflict** — default is 8085; change via `PORT` env var or edit `server.py`.
- **Data files are auto-seeded** — `data/` directory and JSON files are created automatically on first run.
