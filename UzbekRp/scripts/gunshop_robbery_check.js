// ponytail: one runnable check for gun-shop heist constants / flow shape
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const server = fs.readFileSync(path.join(root, "dotnet/resources/NeptuneEvo/Core/GunShopRobbery.cs"), "utf8");
const bruce = fs.readFileSync(path.join(root, "dotnet/resources/NeptuneEvo/Core/BruceShop.cs"), "utf8");
const client = fs.readFileSync(path.join(root, "src_client/fractions/gunShopRobbery.js"), "utf8");
const loader = fs.readFileSync(path.join(root, "src_cef/src/lifehud/loader.js"), "utf8");

const asserts = [
  [/ContractPrice = 40000/, server, "contract price 40k"],
  [/MaxCrates = 500/, server, "500 crates"],
  [/MatsPerCrate = 4/, server, "4 mats/crate"],
  [/StartRandomHeist/, server, "random shop start"],
  [/CompleteMafiaDelivery/, server, "mafia delivery"],
  [/SetZonesDisabled/, server, "green zone disable"],
  [/CratesRemaining\+\+/, server, "box loss returns crate"],
  [/isGunShopRobberyTruck/, server, "shared truck flag"],
  [/FactionSupplyManager\.IsAtDedicatedUnloadPoint/, server, "dedicated unload"],
  [/wanted|розыск/i, server, "no wanted", true],
  [/StartRandomHeist\(player, fracId\)/, bruce, "bruce starts random heist"],
  [/OpenShopPicker\(player, fracId, price\)/, bruce, "bruce opens picker", true],
  [/prop_box_ammo03a/, fs.readFileSync(path.join(root, "dotnet/resources/NeptuneEvo/Core/GunShopRobberyLocations.cs"), "utf8"), "ammo crate model"],
  [/-660\.36f, -940\.28f, 21\.83f/, fs.readFileSync(path.join(root, "dotnet/resources/NeptuneEvo/Core/GunShopRobberyLocations.cs"), "utf8"), "crate coords shop1"],
  [/gunShopRobberyTryLoad/, client, "client load helper"],
  [/gunShopRobberyHudShow/, client, "client hud show", true],
  [/gunShopRobbery\/hud\.css/, loader, "hud css removed", true],
  [/gunShopRobbery\/hud\.js/, loader, "hud js removed", true],
  [/Транспорт для ограбления: \|v\|/, server, "chat GPS icon for matka"],
  [/Цель: \{shopName\} \|v\|/, server, "chat GPS icon for gun shop"],
  [/GPS \{spawnPos/, server, "no raw GPS coords in chat", true],
];

let failed = 0;
for (const [re, src, name, mustAbsent] of asserts) {
  const hit = re.test(src);
  const ok = mustAbsent ? !hit : hit;
  if (!ok) {
    console.error("FAIL:", name);
    failed++;
  }
}

if (failed) {
  console.error(`gunshop_robbery_check: ${failed} failed`);
  process.exit(1);
}
console.log("gunshop_robbery_check: ok");
