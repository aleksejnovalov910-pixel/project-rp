const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..");
const checks = [];
function read(rel) { return fs.readFileSync(path.join(ROOT, rel), "utf8"); }
function assert(name, cond) { checks.push({ name, ok: !!cond }); if (!cond) console.error("FAIL:", name); }
assert("faction shows Rank not Id", read("dotnet/resources/NeptuneEvo/AleSystems/AdminConsole.cs").includes("FractionNames[fractionData.Id]} ({fractionData.Rank})"));
const rpc = read("dotnet/resources/NeptuneEvo/AleSystems/AdminConsoleRpc.cs");
assert("history opens modal uuid", rpc.includes("openHistory = histUuid") && rpc.includes("client.adminConsole.openHistory"));
assert("warn joins reason", rpc.includes('string.Join(" ", args.Skip(1)'));
assert("aad joins message", rpc.includes('Commands.CMD_aad(player, string.Join(" ", args.Select(a => a.ToString())))'));
assert("SendPunishment uses LifeHud", read("dotnet/resources/NeptuneEvo/Main.cs").includes("LifeHudChatPush(p, message)"));
const oCmd = read("dotnet/resources/NeptuneEvo/Core/Commands_AdminSpec.cs");
assert("o is server-wide NRP", oCmd.includes("OChat") && oCmd.includes("LifeHudChatPushTemplate") && oCmd.includes("(( {name}:"));
const cmds = read("dotnet/resources/NeptuneEvo/Core/Commands.cs");
assert("aad uses LifeHud red", cmds.includes("[AAD]") && cmds.includes("Trigger.LifeHudChatPush(foreachPlayer, line)"));
assert("dead White Company blip removed", !read("dotnet/resources/NeptuneEvo/Fractions/Fabrication.cs").includes("White Company"));
const veh = read("dotnet/resources/NeptuneEvo/Core/Vehicle.cs");
assert("personal vehicle enter gated", veh.includes("VehicleAccess.Personal || vehicleLocalData.Access == VehicleAccess.Garage") && veh.includes("HasVehicleKeyAccess"));
assert("HasVehicleKeyAccess helper", veh.includes("public static bool HasVehicleKeyAccess"));
const sel = read("dotnet/resources/NeptuneEvo/Core/Selecting.cs");
assert("trunk/hood use key access", (sel.match(/HasVehicleKeyAccess/g) || []).length >= 3);
assert("no police faction trunk bypass", !sel.includes("IsFractionPolic"));
assert("cef opens history from command data", read("client_packages/cef/AdminConsole/js/console.js").includes("a&&a.openHistory&&loadAndShowPlayerHistory"));
assert("client event openHistory", read("client_packages/cef/AdminConsole/js/clientConsole.js").includes("client.adminConsole.openHistory"));
assert("admin inputs block game binds", read("client_packages/cef/AdminConsole/js/console.js").includes("window.adminConsole=adminConsole"));
const orgsMenu = read("src_client/admin/orgsMenuBrowser.js");
assert("makeleader faction event is not recursive", !orgsMenu.includes("mp.events.add('client.admin.fractionMenu'"));
const failed = checks.filter(c => !c.ok);
if (failed.length) { console.error("FAIL: " + failed.length + "/" + checks.length); process.exit(1); }
console.log("OK: " + checks.length + " checks");