const path = require("path");
const mysql = require(path.join("C:/Users/Admin/Desktop/wewe/server/node_modules/mysql2/promise"));
(async () => {
  const c = await mysql.createConnection({ host: "127.0.0.1", user: "root", password: "root", database: "next" });
  const [r] = await c.query("SELECT uuid, firstname, lastname, adminlvl, lvl, money FROM characters WHERE uuid=6 OR firstname LIKE '%Gllev%' OR lastname LIKE '%Gllev%' LIMIT 40");
  console.log("matches", JSON.stringify(r, null, 2));
  const [r2] = await c.query("SELECT uuid, firstname, lastname FROM characters WHERE uuid BETWEEN 1 AND 20 ORDER BY uuid");
  console.log("1-20", JSON.stringify(r2, null, 2));
  await c.end();
})().catch((e) => { console.error(e); process.exit(1); });