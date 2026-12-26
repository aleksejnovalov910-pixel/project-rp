const path = require("path");
const mysql = require(path.join("C:/Users/Admin/Desktop/wewe/server/node_modules/mysql2/promise"));
const FROM = 30;
const TO = 6;
(async () => {
  const c = await mysql.createConnection({ host: "127.0.0.1", user: "root", password: "root", database: "next", multipleStatements: true });
  const [src] = await c.query("SELECT uuid, firstname, lastname FROM characters WHERE uuid=?", [FROM]);
  if (!src.length) throw new Error("source uuid " + FROM + " not found");
  console.log("source", src[0]);
  const [dst] = await c.query("SELECT uuid FROM characters WHERE uuid=?", [TO]);
  if (dst.length) throw new Error("target uuid " + TO + " already occupied");
  const [cols] = await c.query(
    "SELECT TABLE_NAME, COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND DATA_TYPE IN ('int','bigint','mediumint','smallint','tinyint') AND (COLUMN_NAME IN ('uuid','owner_uuid','char_id','character_uuid','charid','playerid','player_uuid') OR COLUMN_NAME LIKE '%\\_uuid')"
  );
  await c.query("SET FOREIGN_KEY_CHECKS=0");
  const report = [];
  for (const row of cols) {
    const table = row.TABLE_NAME;
    const col = row.COLUMN_NAME;
    try {
      const [res] = await c.query("UPDATE `" + table + "` SET `" + col + "`=? WHERE `" + col + "`=?", [TO, FROM]);
      if (res.affectedRows > 0) report.push(table + "." + col + ": " + res.affectedRows);
    } catch (e) {
      report.push(table + "." + col + ": ERR " + e.message);
    }
  }
  const [strCols] = await c.query(
    "SELECT TABLE_NAME, COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND DATA_TYPE IN ('varchar','text','mediumtext','longtext') AND COLUMN_NAME IN ('location','owner','holder','data','json','payload','sqlid')"
  );
  for (const row of strCols) {
    const table = row.TABLE_NAME;
    const col = row.COLUMN_NAME;
    try {
      const [res] = await c.query(
        "UPDATE `" + table + "` SET `" + col + "` = REPLACE(`" + col + "`, ?, ?) WHERE `" + col + "` LIKE ?",
        ["char_" + FROM, "char_" + TO, "%char_" + FROM + "%"]
      );
      if (res.affectedRows > 0) report.push(table + "." + col + " replace char_: " + res.affectedRows);
    } catch (e) {}
  }
  await c.query("SET FOREIGN_KEY_CHECKS=1");
  const [check] = await c.query("SELECT uuid, firstname, lastname, adminlvl, lvl FROM characters WHERE uuid IN (?,?)", [FROM, TO]);
  console.log("after", check);
  console.log("updates", report);
  await c.end();
})().catch((e) => { console.error(e); process.exit(1); });