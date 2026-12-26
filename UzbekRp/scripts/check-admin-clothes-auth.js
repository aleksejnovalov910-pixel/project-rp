const fs = require("fs");
const path = require("path");
const cs = fs.readFileSync(path.join(__dirname, "../dotnet/resources/NeptuneEvo/AleSystems/AdminConsole.cs"), "utf8");
const auth = fs.readFileSync(path.join(__dirname, "../dotnet/resources/NeptuneEvo/Players/AdminAuth.cs"), "utf8");
function assert(c, m) { if (!c) { console.error("FAIL:", m); process.exit(1); } }
assert(cs.includes("AdminTopCvariation = 3"), "top cv 3 = jbib_002");
assert(cs.includes("AdminLegsCvariation = 22"), "legs cv 22 = lowr_021");
assert(cs.includes("== 577"), "male top drawable 577");
assert(cs.includes("== 237"), "male legs drawable 237");
assert(cs.includes("internal static void EquipAdminClothes"), "EquipAdminClothes callable from AdminAuth");
assert(auth.includes("EquipAdminClothes(player)"), "admin clothes DLC wired into admin authorization itself");
console.log("OK admin drawable off-by-one fix + clothes wired into AdminAuth");
