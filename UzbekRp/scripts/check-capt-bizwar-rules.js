/**
 * Smoke: capt/bizwar prep, freeze, window, entry coords.
 * Run: node scripts/check-capt-bizwar-rules.js
 */
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const expect = (c, m) => {
    if (!c) throw new Error(m);
};

const biz = read("dotnet/resources/NeptuneEvo/Fractions/MafiaBizWarRepository.cs");
const capt = read("dotnet/resources/NeptuneEvo/Fractions/GangCapture.cs");
const war = read("dotnet/resources/NeptuneEvo/World/War/Repository.cs");
const warJs = read("src_client/table/war.js");
const settings = read("settings/serverSettings.json");

expect(biz.includes("DateTime.Now.Hour < 13 || DateTime.Now.Hour >= 23"), "bizwar 13-23");
expect(capt.includes("DateTime.Now.Hour < 13 || DateTime.Now.Hour >= 23"), "capt 13-23");
expect(biz.includes("BypassWarDeclareRestrictions = false"), "restrictions on");
expect(biz.includes("MovementLockSeconds = 180"), "biz freeze 3m");
expect(capt.includes("MovementLockSeconds = 180"), "capt freeze 3m");
expect(biz.includes("war.Status != WarStatus.Protection"), "biz no jump after prep");
expect(capt.includes("war.Status != WarStatus.Protection"), "capt no jump after prep");
expect(biz.includes("-15.05f, -1420.07f, 28.33f"), "Families marker");
expect(biz.includes("853.49f, -2363.87f, 29.35f"), "Vagos marker");
expect(biz.includes("1345.01f, -2088.42f, 51.00f"), "MG marker");
expect(biz.includes("180.01f, -1722.56f, 28.39f"), "Ballas marker");
expect(biz.includes("923.62f, -1584.03f, 29.37f"), "Bloods marker");
expect(biz.includes("-96.53f, 941.57f, 232.03f"), "AM marker");
expect(biz.includes("-1865.93f, 2070.25f, 140.00f"), "LCN marker");
expect(biz.includes("-1018.00f, 287.33f, 66.02f"), "Yakuza marker");
expect(biz.includes("-1495.17f, 122.09f, 54.65f"), "RM marker");
expect(biz.includes("1407.32f, 1141.89f, 113.44f"), "MM marker");
expect(settings.includes('"CaptureNextTimeMinutes": 30'), "30m booking CD");
expect(war.includes("!IsIsolatedGangCapture(war)"), "capt weapon gate");
expect(war.includes("OnWarEntryPhaseEnd"), "markers removed after prep");
expect(warJs.includes("isPrepareState && isAttackSide"), "only attack locked in prep");

console.log("OK capt/bizwar rules");