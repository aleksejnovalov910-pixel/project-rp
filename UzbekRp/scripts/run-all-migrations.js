const { spawnSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const MIG_DIR = path.join(ROOT, "DB", "migrations");
const CFG = JSON.parse(fs.readFileSync(path.join(ROOT, "settings", "mainDB.json"), "utf8"));
const MYSQL = process.env.MYSQL_EXE || "C:\\Program Files\\MariaDB 12.3\\bin\\mysql.exe";
const SKIP_RE = /(ROLLBACK|full_wipe|wipe_economy)/i;

function mysqlArgs(extra) {
  return [
    "-h" + (CFG.Server || "127.0.0.1"),
    "-u" + (CFG.User || "root"),
    "-p" + (CFG.Password || ""),
    "--default-character-set=utf8mb4",
    CFG.DataBase || "next",
  ].concat(extra || []);
}

function readSql(filePath) {
  const buf = fs.readFileSync(filePath);
  if (buf.length >= 2 && buf[0] === 0xff && buf[1] === 0xfe) {
    return buf.slice(2).toString("utf16le");
  }
  if (buf.length >= 2 && buf[0] === 0xfe && buf[1] === 0xff) {
    const swapped = Buffer.alloc(buf.length - 2);
    for (let i = 2; i + 1 < buf.length; i += 2) {
      swapped[i - 2] = buf[i + 1];
      swapped[i - 1] = buf[i];
    }
    return swapped.toString("utf16le");
  }
  if (buf.length >= 4 && buf[1] === 0 && buf[3] === 0 && buf[0] !== 0) {
    return buf.toString("utf16le");
  }
  let sql = buf.toString("utf8");
  if (sql.charCodeAt(0) === 0xfeff) sql = sql.slice(1);
  return sql;
}

function runSql(sql, label) {
  const r = spawnSync(MYSQL, mysqlArgs(), {
    input: sql,
    encoding: "utf8",
    maxBuffer: 50 * 1024 * 1024,
  });
  if (r.status !== 0) {
    const err = (r.stderr || r.stdout || "").trim();
    throw new Error(label + ": " + (err || ("exit " + r.status)));
  }
  return (r.stdout || "").trim();
}

function ensureTracker() {
  runSql(
    "CREATE TABLE IF NOT EXISTS `_schema_migrations` (`name` VARCHAR(255) NOT NULL PRIMARY KEY, `applied_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;",
    "tracker"
  );
}

function appliedSet() {
  const out = runSql("SELECT `name` FROM `_schema_migrations`;", "list");
  const set = new Set();
  for (const line of out.split(/\r?\n/)) {
    const n = line.trim();
    if (n && n !== "name") set.add(n);
  }
  return set;
}

function markApplied(name) {
  const safe = name.replace(/'/g, "''");
  runSql(
    "INSERT INTO `_schema_migrations` (`name`) VALUES ('" + safe + "') ON DUPLICATE KEY UPDATE `applied_at` = CURRENT_TIMESTAMP;",
    "mark " + name
  );
}

function main() {
  if (!fs.existsSync(MYSQL)) {
    console.error("mysql.exe not found:", MYSQL);
    process.exit(1);
  }
  console.log("DB " + CFG.Server + "/" + CFG.DataBase + " as " + CFG.User);
  ensureTracker();
  const done = appliedSet();
  const files = fs.readdirSync(MIG_DIR).filter(function (n) { return n.endsWith(".sql"); }).sort(function (a, b) { return a.localeCompare(b, "en"); });
  var ok = 0, skip = 0, fail = 0, already = 0;
  for (var i = 0; i < files.length; i++) {
    var name = files[i];
    if (SKIP_RE.test(name)) { console.log("SKIP  " + name + " (destructive/rollback)"); skip++; continue; }
    if (done.has(name)) { console.log("DONE  " + name); already++; continue; }
    var sql = readSql(path.join(MIG_DIR, name));
    if (sql.indexOf("version https://git-lfs.github.com/spec/v1") === 0) { console.log("SKIP  " + name + " (git-lfs pointer)"); skip++; continue; }
    try {
      runSql(sql, name);
      markApplied(name);
      console.log("OK    " + name);
      ok++;
    } catch (e) {
      var msg = String(e.message || e);
      if (/Duplicate column|already exists|Duplicate key name|Can't DROP|Unknown column|Duplicate entry/i.test(msg)) {
        markApplied(name);
        console.log("OK*   " + name + " (already applied / idempotent)");
        ok++;
      } else {
        console.error("FAIL  " + name);
        console.error("      " + msg.split("\n")[0]);
        fail++;
      }
    }
  }
  console.log("\nApplied: " + ok + ", already: " + already + ", skipped: " + skip + ", failed: " + fail);
  process.exit(fail ? 1 : 0);
}

main();