const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");

const settings = fs.readFileSync(path.join(root, "dotnet/resources/NeptuneEvo/Players/Phone/Settings/Models/SettingsData.cs"), "utf8");
const rpc = fs.readFileSync(path.join(root, "dotnet/resources/NeptuneEvo/Players/Phone/Smartphone/Rpc.cs"), "utf8");
const biz = fs.readFileSync(path.join(root, "dotnet/resources/NeptuneEvo/Core/Businesses.cs"), "utf8");
const bank = fs.readFileSync(path.join(root, "dotnet/resources/NeptuneEvo/MoneySystem/BankCashier.cs"), "utf8");
const chars = fs.readFileSync(path.join(root, "dotnet/resources/NeptuneEvo/Chars/Repository.cs"), "utf8");
const frac = fs.readFileSync(path.join(root, "dotnet/resources/Localization/Lang/LibraryRu.cs"), "utf8");
const vehClient = fs.readFileSync(path.join(root, "src_client/admin/adminCommandsMenu.js"), "utf8");

const asserts = [
  [/public int Balance = 0/, settings, "SettingsData.Balance"],
  [/balance = characterData\.Money/, rpc, "GetMySimData not cash", true],
  [/GetBalance\(player\)/, rpc, "GetMySimData uses phone balance"],
  [/OnAddSim\(player, number\)/, biz, "buy activates sim"],
  [/case "\u041f\u043e\u043f\u043e\u043b\u043d\u0438\u0442\u044c \u0442\u0435\u043b\u0435\u0444\u043e\u043d"/, bank, "bank phone top-up"],
  [/characterData\.Sim == Convert\.ToInt32\(Item\.Data\)/, chars, "sim use checks Sim not UUID"],
  [/\u043f\u043e\u043f\u043e\u043b\u043d\u0438\u043b \u0444\u0440\u0430\u043a\u0446\u0438\u044e/, frac, "faction deposit wording"],
  [/\u0441\u043d\u044f\u043b \u0441 \u0431\u0430\u043d\u043a\u0430 \u0444\u0440\u0430\u043a\u0446\u0438\u0438/, frac, "faction withdraw wording"],
  [/vehicleAction === 'list'/, vehClient, "faction_veh_list no teleport"],
];

let failed = 0;
for (const [re, src, name, mustAbsent] of asserts) {
  const ok = mustAbsent ? !re.test(src) : re.test(src);
  if (!ok) {
    console.error("FAIL:", name);
    failed++;
  }
}
if (failed) {
  console.error("phone_sim_balance_check: " + failed + " failed");
  process.exit(1);
}
console.log("phone_sim_balance_check: ok");
