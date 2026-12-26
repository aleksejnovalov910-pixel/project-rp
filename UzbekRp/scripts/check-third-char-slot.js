const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
function assert(cond, msg) {
  if (!cond) { console.error("FAIL:", msg); process.exit(1); }
}
const hud = fs.readFileSync(path.join(root, "src_client/player/hud.js"), "utf8");
assert(hud.includes("[-1,-1,-1,-2,-2,-2,-2,-2,-2]"), "hud.js default must unlock slot 3");
const auth = fs.readFileSync(path.join(root, "src_client/player/auth.js"), "utf8");
assert(auth.includes("charsSlotArr[i] === -2"), "auth.js must coerce locked slot 3");
const authHtml = fs.readFileSync(path.join(root, "client_packages/auth/index.html"), "utf8");
assert(authHtml.includes("characterList.length < 3"), "auth UI allows 3 chars");
assert(authHtml.includes("=== -2"), "auth create picks locked-as-free slots");
const main = fs.readFileSync(path.join(root, "client_packages/main.js"), "utf8");
assert(main.includes("[-1,-1,-1,-2,-2,-2,-2,-2,-2]"), "built main.js must unlock slot 3");
const authCs = fs.readFileSync(path.join(root, "dotnet/resources/NeptuneEvo/Accounts/Autorization/Repository.cs"), "utf8");
assert(authCs.includes("Character3, -1"), "login must persist Character3 unlock");
const createCs = fs.readFileSync(path.join(root, "dotnet/resources/NeptuneEvo/Core/Customization.cs"), "utf8");
assert(createCs.includes("slot < 3 && accountData.Chars[slot] == -2"), "create must free locked slot 3");
console.log("ok: third character slot unlocked");
