const assert = require("assert");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const weapon = fs.readFileSync(path.join(root, "src_client/player/weapon.js"), "utf8");
const damage = fs.readFileSync(path.join(root, "src_client/player/damage/index.js"), "utf8");
const server = fs.readFileSync(path.join(root, "dotnet/resources/NeptuneEvo/Core/WeaponRepository.cs"), "utf8");

assert.ok(weapon.includes("holdEmptyWeapon"), "empty clip must keep the gun without dummy reserve");
assert.ok(weapon.includes("abortUnauthorizedReload"), "must cancel GTA auto-reload when inventory is empty");
assert.ok(!weapon.includes("Math.max(ammo, 1)"), "applyWeaponClip must not leave reserve=1");
assert.ok(!weapon.includes("ensurePedWeapon(ped.handle, wHash, 1, 0)"), "pin must not give a phantom round");
assert.ok(weapon.includes("client.weapon.reloadFailed"), "failed reload must strip dummy ammo");
assert.ok(!damage.includes("Math.max(clipAmmo, 1)"), "damage restore must not give dummy ammo");
assert.ok(!/SET_PED_AMMO[\s\S]{0,80},\s*1\)/.test(damage), "damage restore must not plant reserve=1");
assert.ok(server.includes("У вас нет патронов в инвентаре"), "server still rejects empty inventory");

console.log("OK empty-clip reload cannot invent 1 round");
