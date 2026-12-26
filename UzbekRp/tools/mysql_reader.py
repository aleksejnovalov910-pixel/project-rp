# -*- coding: utf-8 -*-
"""Tiny helper: run a SELECT against the local MariaDB and return rows as tuples."""
import subprocess

MYSQL = r"C:\Program Files\MariaDB 12.3\bin\mysql.exe"
DB = "nextconfig"

def query(sql, db=DB):
    out = subprocess.run(
        [MYSQL, "--default-character-set=utf8mb4", "-uroot", "-proot", "-N", "-B", db, "-e", sql],
        capture_output=True, text=True, encoding="utf-8", errors="replace",
    )
    if out.returncode != 0:
        raise RuntimeError(f"mysql failed: {out.stderr.strip()}")
    rows = []
    for line in out.stdout.splitlines():
        if line:
            rows.append(tuple(line.split("\t")))
    return rows
