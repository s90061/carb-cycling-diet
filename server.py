#!/usr/bin/env python3
"""
Carbon Cycling Diet Tracker - API Server
Zero-dependency Python stdlib HTTP server with JSON file storage.

Usage:
  python3 server.py           # Start on port 8085
  PORT=3000 python3 server.py # Custom port
"""
import json
import os
import sys
from http.server import HTTPServer, SimpleHTTPRequestHandler
from urllib.parse import urlparse

# Resolve paths relative to this script's directory
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
BASE_DIR = SCRIPT_DIR           # Frontend static files
DATA_DIR = os.path.join(SCRIPT_DIR, "data")

PORT = int(os.environ.get("PORT", 8085))

RECORDS_FILE = os.path.join(DATA_DIR, "records.json")
FOODS_FILE = os.path.join(DATA_DIR, "foods.json")
SETTINGS_FILE = os.path.join(DATA_DIR, "settings.json")
THEME_FILE = os.path.join(DATA_DIR, "theme.json")

# Default settings (與 8082 相同結構)
DEFAULT_SETTINGS = {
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

def read_json(path, default):
    try:
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    except (FileNotFoundError, json.JSONDecodeError):
        return default

def write_json(path, data):
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)

def get_settings():
    s = read_json(SETTINGS_FILE, DEFAULT_SETTINGS)
    # Convert weekly_plan to weeklyPlan for frontend compatibility
    if 'weekly_plan' in s and 'weeklyPlan' not in s:
        s['weeklyPlan'] = s.pop('weekly_plan')
    # Also handle nested conversion if needed
    if 'weeklyPlan' in s:
        wp = s['weeklyPlan']
        for day, plan in wp.items():
            if isinstance(plan, dict) and 'name' in plan:
                # Keep only the fields frontend needs
                s['weeklyPlan'][day] = {
                    'carbon': plan.get('carbon', '-'),
                    'diet': plan.get('diet', ''),
                    'exercise_desc': plan.get('exercise_desc', '')
                }
    return s

def init_files():
    """Auto-create data directory and seed empty files on first run."""
    os.makedirs(DATA_DIR, exist_ok=True)
    if not os.path.exists(RECORDS_FILE):
        write_json(RECORDS_FILE, [])
    if not os.path.exists(FOODS_FILE):
        write_json(FOODS_FILE, [])
    if not os.path.exists(SETTINGS_FILE):
        write_json(SETTINGS_FILE, DEFAULT_SETTINGS)
    if not os.path.exists(THEME_FILE):
        write_json(THEME_FILE, "dark")

init_files()

class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=BASE_DIR, **kwargs)

    def send_json(self, data, status=200):
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-cache")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(json.dumps(data, ensure_ascii=False).encode("utf-8"))

    def read_json_body(self):
        content_length = int(self.headers.get("Content-Length", 0))
        body = self.rfile.read(content_length).decode("utf-8")
        return json.loads(body) if body else {}

    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_GET(self):
        path = urlparse(self.path).path
        
        if path == "/api/records":
            records = read_json(RECORDS_FILE, [])
            self.send_json(records)
        elif path == "/api/foods":
            foods = read_json(FOODS_FILE, [])
            self.send_json(foods)
        elif path == "/api/settings":
            settings = get_settings()
            self.send_json(settings)
        elif path == "/api/theme":
            theme = read_json(THEME_FILE, "dark")
            self.send_json({"theme": theme})
        else:
            # Serve static files from BASE_DIR
            super().do_GET()

    def do_POST(self):
        path = urlparse(self.path).path
        body = self.read_json_body()

        if path == "/api/records":
            records = read_json(RECORDS_FILE, [])
            record = body

            # Calculate totals
            record["total_consumed"] = sum(m.get("kcal", 0) for m in record.get("meals", []))
            record["total_burned"] = (record.get("bmr") or 0) + (record.get("exercise_kcal") or 0)
            record["deficit"] = record["total_consumed"] - record["total_burned"]
            record["fat_kg"] = round(record["deficit"] / 7700, 3)

            # Add carbon info
            settings = get_settings()
            if record.get("date"):
                parts = record["date"].split("-")
                from datetime import datetime
                dt = datetime(int(parts[0]), int(parts[1]), int(parts[2]))
                day = str(dt.weekday())
                plan = settings.get("weeklyPlan", {}).get(day, {})
                record["carbon"] = plan.get("carbon", "-")

            # Upsert
            date = record.get("date")
            idx = next((i for i, r in enumerate(records) if r.get("date") == date), -1)
            if idx > -1:
                records[idx] = record
            else:
                records.append(record)

            write_json(RECORDS_FILE, records)
            self.send_json({"ok": True})

        elif path == "/api/foods":
            foods = read_json(FOODS_FILE, [])
            name = body.get("name", "").strip()
            kcal = body.get("kcal", 0)
            if not name or not kcal:
                self.send_json({"error": "name and kcal required"}, 400)
                return
            idx = next((i for i, f in enumerate(foods) if f.get("name") == name), -1)
            if idx > -1:
                foods[idx]["kcal"] = kcal
            else:
                foods.append({"id": str(len(foods) + 1), "name": name, "kcal": kcal})
            write_json(FOODS_FILE, foods)
            self.send_json({"ok": True})

        elif path == "/api/settings":
            settings = body
            write_json(SETTINGS_FILE, settings)
            self.send_json({"ok": True})

        elif path == "/api/theme":
            theme = body.get("theme", "dark")
            write_json(THEME_FILE, theme)
            self.send_json({"ok": True})

        elif path == "/api/records/delete":
            date = body.get("date")
            records = read_json(RECORDS_FILE, [])
            records = [r for r in records if r.get("date") != date]
            write_json(RECORDS_FILE, records)
            self.send_json({"ok": True})

        elif path == "/api/foods/delete":
            fid = body.get("id")
            foods = read_json(FOODS_FILE, [])
            foods = [f for f in foods if str(f.get("id")) != str(fid)]
            write_json(FOODS_FILE, foods)
            self.send_json({"ok": True})

        else:
            self.send_json({"error": "not found"}, 404)

    def log_message(self, format, *args):
        print(f"[{self.log_date_time_string()}] {args[0]}")


if __name__ == "__main__":
    import socketserver
    
    class ReuseAddrHTTPServer(HTTPServer):
        allow_reuse_address = True
    
    with ReuseAddrHTTPServer(("0.0.0.0", PORT), Handler) as httpd:
        print(f"🍽️  Carbon Cycling Diet Server started on http://0.0.0.0:{PORT}")
        print(f"📁 Data directory: {DATA_DIR}")
        print("Press Ctrl+C to stop.")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\n👋 Server stopped.")
