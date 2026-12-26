const mysql = require("mysql2/promise");
(async () => {
  const c = await mysql.createConnection({ host: "127.0.0.1", user: "root", password: "root", database: "next" });
  await c.query(
    "CREATE TABLE IF NOT EXISTS player_roulette_gifts (" +
    "id INT NOT NULL AUTO_INCREMENT," +
    "uuid INT NOT NULL," +
    "case_id INT NOT NULL DEFAULT 0," +
    "item_index INT NOT NULL DEFAULT 0," +
    "amount INT NOT NULL DEFAULT 0," +
    "sell_price INT NOT NULL DEFAULT 0," +
    "image VARCHAR(64) NOT NULL DEFAULT ''," +
    "image_class VARCHAR(32) NOT NULL DEFAULT 'blue'," +
    "name VARCHAR(128) NOT NULL DEFAULT ''," +
    "prize_json TEXT NOT NULL," +
    "created DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP," +
    "PRIMARY KEY (id), KEY idx_uuid (uuid)" +
    ") ENGINE=InnoDB DEFAULT CHARSET=utf8mb4"
  );
  const [r] = await c.query("SHOW TABLES LIKE 'player_roulette_gifts'");
  console.log("table ok", r.length);
  await c.end();
})().catch((e) => { console.error(e); process.exit(1); });