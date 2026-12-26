import json
import pathlib
import re
import sys

import pymysql

ROOT = pathlib.Path(__file__).resolve().parents[1]
SETTINGS = ROOT / "settings" / "mainDB.json"
SQL_FILE = ROOT / "DB" / "migrations" / "add_casino_site_wheel_cooldown.sql"


def load_cfg():
    data = json.loads(SETTINGS.read_text(encoding="utf-8"))
    return {
        "host": data.get("Server", "127.0.0.1"),
        "user": data.get("User", "root"),
        "password": data.get("Password", ""),
        "database": data.get("DataBase", "next"),
        "charset": "utf8mb4",
        "autocommit": True,
    }


def load_statements():
    text = SQL_FILE.read_text(encoding="utf-8")
    text = re.sub(r"--[^\n]*", "", text)
    parts = [part.strip() for part in text.split(";") if part.strip()]
    return [part + ";" for part in parts]


def main():
    cfg = load_cfg()
    statements = load_statements()

    print(f"Connecting to {cfg['host']} / {cfg['database']} as {cfg['user']}")

    conn = pymysql.connect(**cfg)
    try:
        with conn.cursor() as cur:
            for stmt in statements:
                print(f"EXEC: {stmt}")
                cur.execute(stmt)

            cur.execute("SHOW COLUMNS FROM `characters` LIKE 'casino%'")
            rows = cur.fetchall()
            print("COLUMNS:")
            for row in rows:
                print(" ", row)
    finally:
        conn.close()

    print("Migration completed successfully.")


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(f"Migration failed: {exc}", file=sys.stderr)
        sys.exit(1)
