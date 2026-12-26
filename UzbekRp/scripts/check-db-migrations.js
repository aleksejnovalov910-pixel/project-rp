const fs = require("fs");
const path = require("path");

const migrations = path.join(__dirname, "..", "DB", "migrations");
let errors = 0;
let warnings = 0;

for (const name of fs.readdirSync(migrations).filter((name) => name.endsWith(".sql")).sort()) {
    const sql = fs.readFileSync(path.join(migrations, name), "utf8");
    const active = sql.replace(/^\s*--.*$/gm, "");

    if (sql.startsWith("version https://git-lfs.github.com/spec/v1")) {
        console.log(`BLOCKED ${name}: Git LFS pointer`);
        warnings++;
        continue;
    }

    if (/CREATE\s+TABLE\s+(?!IF\s+NOT\s+EXISTS)/i.test(active)) {
        console.log(`ERROR   ${name}: CREATE TABLE lacks IF NOT EXISTS`);
        errors++;
    }

    for (const line of active.split(/\r?\n/)) {
        if (/ALTER\s+TABLE.*\bADD\b/i.test(line) && !/ADD\s+(?:COLUMN\s+)?IF\s+NOT\s+EXISTS/i.test(line)) {
            console.log(`ERROR   ${name}: ADD COLUMN lacks IF NOT EXISTS`);
            errors++;
        }
    }

    if (/START\s+TRANSACTION[\s\S]*TRUNCATE\s+TABLE/i.test(active)) {
        console.log(`WARN    ${name}: TRUNCATE implicitly commits; transaction is not rollback protection`);
        warnings++;
    }
}

console.log(`${errors} error(s), ${warnings} warning(s)`);
process.exitCode = errors ? 1 : 0;