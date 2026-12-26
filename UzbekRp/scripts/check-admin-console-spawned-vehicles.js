const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..");
const checks = [];
function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), "utf8");
}
function assert(name, cond) {
  checks.push({ name, ok: !!cond });
  if (!cond) console.error("FAIL:", name);
}

const client = read("client_packages/cef/AdminConsole/js/clientConsole.js");
assert("mp.events loadVehicleList", client.includes('mp.events.add("client_browser_adminConsole_loadVehicleList"'));
assert("requestList remote-only", client.includes("server_adminConsole_vehicle_requestList"));

const consoleJs = read("client_packages/cef/AdminConsole/js/console.js");
assert("label uses number", consoleJs.includes("{{ v.number || v.model }} {{ v.id }} ( {{ v.creator }} )"));
assert("onOpen requests list", consoleJs.includes('onOpen(){serverAPI.send("server_adminConsole_vehicle_requestList")'));
assert("goto/gethere/delete buttons", consoleJs.includes("gotoVeh") && consoleJs.includes("gethereVeh") && consoleJs.includes("deleteVeh") && consoleJs.includes("Удалить"));

const prevent = read("client_packages/cef/AdminConsole/js/preventSelection.js");
assert("selection enabled", prevent.includes("enablePreventSelection = false") && prevent.includes("insideConsole"));

const css = read("client_packages/cef/AdminConsole/css/console.css");
assert("user-select text", css.includes("user-select: text !important"));

const rpc = read("dotnet/resources/NeptuneEvo/AleSystems/AdminConsoleRpc.cs");
assert("delete requires lvl 1+", rpc.includes("characterData.AdminLVL < 1") && rpc.includes("HandleVehicleDelete"));
assert("delete only admin vehicles", rpc.includes("VehicleAccess.Admin") && rpc.includes("HandleVehicleDelete"));

const ac = read("dotnet/resources/NeptuneEvo/AleSystems/AdminConsole.cs");
assert("remote delete lvl 1+", ac.includes("characterData.AdminLVL < 1") && ac.includes("VehicleDelete"));
assert("create applies plate", ac.includes("created.NumberPlate = plate"));

const failed = checks.filter((c) => !c.ok);
if (failed.length) {
  console.error("FAIL: " + failed.length + "/" + checks.length);
  process.exit(1);
}
console.log("OK: " + checks.length + " checks");
