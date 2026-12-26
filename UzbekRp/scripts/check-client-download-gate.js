const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const conf = JSON.parse(fs.readFileSync(path.join(root, "conf.json"), "utf8"));
if (conf["disable-client-packages-ram-cache"] === true) {
  console.error("FAIL: disable-client-packages-ram-cache=true skips first-join download");
  process.exit(1);
}
if (fs.existsSync(path.join(root, "client_packages", "DISABLE_ENCRYPTION_LIST"))) {
  console.error("FAIL: DISABLE_ENCRYPTION_LIST present — Rage skips download and joins bare");
  process.exit(1);
}
const force = path.join(root, "client_packages", "download_force.txt");
if (!fs.existsSync(force) || !fs.readFileSync(force, "utf8").includes("force-download")) {
  console.error("FAIL: missing client_packages/download_force.txt");
  process.exit(1);
}
const dlclist = fs.readFileSync(
  path.join(root, "client_packages", "game_resources", "dlclist.xml"),
  "utf8"
);
if (!/gta5rp_/i.test(dlclist)) {
  console.error("FAIL: custom DLC missing from dlclist.xml");
  process.exit(1);
}
const packsDir = path.join(root, "client_packages", "game_resources", "dlcpacks");
const livePacks = fs.existsSync(packsDir)
  ? fs.readdirSync(packsDir, { withFileTypes: true }).filter((d) => d.isDirectory() && fs.existsSync(path.join(packsDir, d.name, "dlc.rpf")))
  : [];
if (livePacks.length < 30) {
  console.error("FAIL: expected ~35 live dlcpacks, got " + livePacks.length);
  process.exit(1);
}
console.log("OK client download gate (DLC present, force-download set, packs=" + livePacks.length + ")");