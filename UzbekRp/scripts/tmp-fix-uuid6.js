const path = require("path");
const mysql = require(path.join("C:/Users/Admin/Desktop/wewe/server/node_modules/mysql2/promise"));
(async () => {
  const c = await mysql.createConnection({ host: "127.0.0.1", user: "root", password: "root", database: "next" });
  for (const t of ["customization", "phoneinfo"]) {
    const [rows] = await c.query("SELECT * FROM `" + t + "` WHERE uuid IN (6,30)");
    console.log(t, JSON.stringify(rows).slice(0, 500));
  }
  // Fix: delete orphan 6, rename 30 -> 6
  await c.query("SET FOREIGN_KEY_CHECKS=0");
  for (const t of ["customization", "phoneinfo"]) {
    const [r30] = await c.query("SELECT uuid FROM `" + t + "` WHERE uuid=30");
    if (r30.length) {
      await c.query("DELETE FROM `" + t + "` WHERE uuid=6");
      await c.query("UPDATE `" + t + "` SET uuid=6 WHERE uuid=30");
      console.log("fixed", t);
    } else {
      console.log(t, "no uuid 30 left");
    }
  }
  // inventory / items tables?
  const [itemLike] = await c.query("SHOW TABLES LIKE '%item%'");
  console.log("item tables", itemLike.map(x => Object.values(x)[0]));
  const [invLike] = await c.query("SHOW TABLES LIKE '%inv%'");
  console.log("inv tables", invLike.map(x => Object.values(x)[0]));
  // accounts character slots often store uuid in JSON
  const [accCols] = await c.query("SHOW COLUMNS FROM accounts");
  console.log("accounts cols", accCols.map(x => x.Field).join(","));
  const [acc] = await c.query("SELECT login, character1, character2, character3 FROM accounts WHERE character1=30 OR character2=30 OR character3=30 OR character1=6 OR character2=6 OR character3=6 LIMIT 5");
  console.log("accounts", acc);
  // if character slots still 30
  await c.query("UPDATE accounts SET character1=6 WHERE character1=30");
  await c.query("UPDATE accounts SET character2=6 WHERE character2=30");
  await c.query("UPDATE accounts SET character3=6 WHERE character3=30");
  await c.query("SET FOREIGN_KEY_CHECKS=1");
  const [ch] = await c.query("SELECT uuid, firstname, lastname FROM characters WHERE uuid IN (6,30)");
  console.log("chars", ch);
  await c.end();
})().catch(e => { console.error(e); process.exit(1); });