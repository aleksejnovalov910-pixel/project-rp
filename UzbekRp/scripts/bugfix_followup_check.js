const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const checks = [
  [/player\.Position = adminData\.SPPosition;[\s\S]*Trigger\.ClientEvent\(player, "spmode", null, false\);/, "dotnet/resources/NeptuneEvo/Core/AdminSP.cs", "UnSpectate restore then spmode"],
  [/if \(isSwitch\)/, "src_client/admin/spectate.js", "keep freeze on switch"],
  [/setTimeout\([\s\S]*150\)/, "src_client/admin/spectate.js", "delayed unfreeze"],
  [/BuildFractionVehicleListJson\(Convert\.ToInt32\(args\[0\]\)\), true/, "dotnet/resources/NeptuneEvo/AleSystems/AdminConsoleRpc.cs", "console listOnly"],
  [/BuildFractionVehicleListJson\(fractionId\), true/, "dotnet/resources/NeptuneEvo/Core/Commands_AdminChatBridge.cs", "cmd listOnly"],
  [/FGetMoney[\s\S]*Manager\.GetName\(fractionData\.Id\)/, "dotnet/resources/NeptuneEvo/MoneySystem/BankCashier.cs", "deposit fracName"],
  [/FTakenMoney[\s\S]*Manager\.GetName\(fractionData\.Id\)/, "dotnet/resources/NeptuneEvo/MoneySystem/BankCashier.cs", "withdraw fracName"],
  [/\/\/ CheckpointMarker\.Create\(VehicleRepairPosition/, "dotnet/resources/NeptuneEvo/Fractions/Police.cs", "LSPD marker removed"],
  [/ConfirmShop[\s\S]*StartRandomHeist\(player, fractionId\);/, "dotnet/resources/NeptuneEvo/Core/GunShopRobbery.cs", "ConfirmShop random"],
  [/TryTopUpBalance\(player, \(int\)credited/, "dotnet/resources/NeptuneEvo/Players/Phone/Smartphone/Rpc.cs", "BankPay tops phone"],
];
let failed = 0;
for (const [re, rel, label] of checks) {
  const file = path.join(root, rel);
  const text = fs.readFileSync(file, "utf8");
  if (!re.test(text)) {
    console.error("FAIL:", label, "->", rel);
    failed++;
  } else {
    console.log("OK:", label);
  }
}
process.exit(failed ? 1 : 0);
