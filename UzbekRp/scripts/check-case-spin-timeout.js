const assert = require("assert");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const uiJs = fs.readFileSync(path.join(root, "client_packages/interface/lifehud/CasinoMenu/UI/script.js"), "utf8");
const client = fs.readFileSync(path.join(root, "src_client/lifehud/casinoMenu.js"), "utf8");
const server = fs.readFileSync(path.join(root, "dotnet/resources/NeptuneEvo/Players/DonateCasinoMenu.cs"), "utf8");
const fix = fs.readFileSync(path.join(root, "client_packages/interface/lifehud/CasinoMenu/rouletteFix.js"), "utf8");
const html = fs.readFileSync(path.join(root, "client_packages/interface/lifehud/CasinoMenu/roulette.html"), "utf8");

assert.ok(uiJs.includes('event === "server_gRoulette_spin"'), "case spin in rpcOnly");
assert.ok(uiJs.includes('server_gRoulette_spin" ? 60000'), "CEF case spin timeout 60s");
assert.ok(client.includes("CASINO_SPIN_TIMEOUT = 60000"), "client case spin timeout 60s");
assert.ok(server.includes("CaseSpinning"), "server locks concurrent case spins");

const spinFn = server.slice(
  server.indexOf("private static object SpinRoulette"),
  server.indexOf("private static object GetGiftList")
);
assert.ok(spinFn.includes("SaveGiftSync("), "spin saves gifts");
assert.ok(spinFn.includes('Donate.UpdatePrice(player, "cases"'), "spin charges DP");
assert.ok(
  spinFn.indexOf("SaveGiftSync(") < spinFn.indexOf('Donate.UpdatePrice(player, "cases"'),
  "DP charge after gift save"
);
assert.ok(fix.includes("\u041c\u043e\u0438 \u043f\u0440\u0438\u0437\u044b"), "timeout UX points at prize inventory");
assert.ok(html.includes("script.js?v=19"), "cache-bust UI script");
assert.ok(html.includes("rouletteFix.js?v=67"), "cache-bust roulette fix");

console.log("OK case spin timeout / no double-charge");

