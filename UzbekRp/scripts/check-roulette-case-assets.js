/**
 * Smoke check: case prices intact + prize images exist locally at CEF-safe size.
 * Run: node scripts/check-roulette-case-assets.js
 */
const fs = require("fs");
const path = require("path");
const assert = require("assert");

const ROOT = path.join(__dirname, "..");
const CASES = path.join(ROOT, "settings", "rouletteCasesData.json");
const VEH = path.join(ROOT, "client_packages", "interface", "lifehud", "CasinoMenu", "assets", "vehicles");
const INVENTORY_FUNCTIONS = path.join(ROOT, "src_cef", "src", "views", "player", "menu", "elements", "inventory", "functions.js");

const EXPECTED = {
    "Silver Case": { Price: 200, BpPrice: 50, ItemId: 253 },
    "Gold Case": { Price: 400, BpPrice: 100, ItemId: 254 },
    "Armor Case": { Price: 300, BpPrice: 150, ItemId: 257 },
};

const cases = JSON.parse(fs.readFileSync(CASES, "utf8"));
const files = new Set(fs.readdirSync(VEH).map((f) => f.toLowerCase()));
const inventoryFunctions = fs.readFileSync(INVENTORY_FUNCTIONS, "utf8");
let failed = 0;

for (const [name, prices] of Object.entries(EXPECTED)) {
    const c = cases.find((x) => x.Name === name);
    if (!c) {
        console.error("MISSING case", name);
        failed++;
        continue;
    }
    if (c.Price !== prices.Price || c.BpPrice !== prices.BpPrice) {
        console.error("PRICE drift", name, c.Price, c.BpPrice, "expected", prices);
        failed++;
    }
    const caseIndex = cases.indexOf(c);
    if (c.ItemId !== prices.ItemId || !new RegExp(`\\b${c.ItemId}:\\s*${caseIndex}\\b`).test(inventoryFunctions)) {
        console.error("CASE mapping drift", name, c.ItemId, caseIndex);
        failed++;
    }
    const caseImg = (c.Image.includes(".") ? c.Image : c.Image + ".png").toLowerCase();
    if (!files.has(caseImg)) {
        console.error("MISSING case image", name, caseImg);
        failed++;
    }
    for (const item of c.RouletteItemsData || []) {
        const img = String(item.Image || "money");
        const n = (img.includes(".") ? img : img + ".png").toLowerCase();
        if (!files.has(n)) {
            console.error("MISSING prize image", name, n);
            failed++;
        }
    }
}

// Spot-check that hi-res bloat did not return (adder was 2560x1440 / ~1.8MB).
const adder = path.join(VEH, "adder.png");
if (fs.existsSync(adder)) {
    const size = fs.statSync(adder).size;
    if (size > 400 * 1024) {
        console.error("adder.png still too large for CEF:", size, "run scripts/resize-roulette-assets.ps1");
        failed++;
    }
}

const read = (file) => fs.readFileSync(path.join(ROOT, file), "utf8");
const remote = read("dotnet/resources/NeptuneEvo/Players/DonateCasinoMenu.cs");
const casino = read("dotnet/resources/NeptuneEvo/NewCasino/LuckyWheel/LuckyWheel.cs");
const client = read("src_client/casino/spin.js");
const jackpot = read("src_cef/src/views/casino/jacpot/index.svelte");
const commandAccess = read("dotnet/resources/NeptuneEvo/Functions/CommandsAccess.cs");

for (const type of ['case "cash":', 'case "dp":', 'case "chips":', 'case "item":'])
    assert.ok(casino.includes(type), `Casino Jackpot does not grant ${type}`);
assert.ok(casino.includes("PendingPrizes[characterData.UUID] = prize"));
assert.ok(casino.includes("DonateCasinoMenu.QueuePrizeForF10(player, vehicle, 1)"));
const casinoPrizeMap = casino.slice(
    casino.indexOf("private static PendingWheelPrize CreatePendingPrize"),
    casino.indexOf("private static PendingWheelPrize CreateRandomItemPrize")
);
assert.ok(/case 3:[\s\S]*case 7:[\s\S]*case 11:[\s\S]*case 14:[\s\S]*sectorChips/.test(casinoPrizeMap));
assert.ok(/case 2:[\s\S]*case 6:[\s\S]*case 10:[\s\S]*case 17:[\s\S]*case 19:/.test(casinoPrizeMap));
assert.ok(/case 13:[\s\S]*CreateCostumePrize/.test(casinoPrizeMap));
assert.ok(casinoPrizeMap.includes("Rnd.Next(100, 501)"));
assert.ok(remote.includes("GrantCurrencyPrize(player, item, amount"));
assert.ok(remote.includes("stored.F10Pending = true"));
assert.ok(remote.includes('case "server_playerGift_got":') &&
    remote.includes("result = SendGiftToF10(player, ParseGiftId(argsJson), out error);"));
assert.ok(remote.includes("isCurrency ? 0 : stored.SellPrice"));
assert.ok(!/if \(IsCurrencyPrize\(item\)\)[\s\S]{0,400}stored\.F10Pending = true/.test(remote));
assert.ok(remote.includes("gift == null || IsGiftF10Pending(gift)"));
assert.ok(remote.indexOf("CanClaimStoredGift(player, item)") <
    remote.indexOf("db.PlayerRouletteGifts.Where(g => g.Id == giftId).Delete()"));
const sitePrizeMap = remote.slice(
    remote.indexOf("private static string ApplySiteWheelPrize"),
    remote.indexOf("private static RouletteItemData CreateSiteWeaponPrize")
);
assert.ok(/case 3:[\s\S]*case 7:[\s\S]*case 11:[\s\S]*case 14:[\s\S]*sectorChips/.test(sitePrizeMap));
assert.ok(/case 2:[\s\S]*case 6:[\s\S]*case 10:[\s\S]*case 17:[\s\S]*case 19:/.test(sitePrizeMap));
assert.ok(/case 1:[\s\S]*case 5:[\s\S]*case 9:[\s\S]*case 15:[\s\S]*CreateSiteMysticPrize/.test(sitePrizeMap));
assert.ok(/case 13:[\s\S]*Уникальный костюм/.test(sitePrizeMap));
assert.ok(sitePrizeMap.includes("rand.Next(100, 501)"));
assert.ok(client.includes("client.luckywheel.pending.claim"));
assert.ok(jackpot.includes("claimWheelPrize"));
assert.ok(remote.includes("CREATE TABLE IF NOT EXISTS `player_wheel_history`"));
assert.ok(remote.includes("RecordWheelEvent(characterData.UUID"));
assert.ok(remote.includes("admin_reset_all") && remote.includes("admin_one_minute_all"));
assert.ok(remote.includes("[Command(AdminCommands.WheelMinute)]"));
assert.ok(remote.includes("[Command(AdminCommands.ResetWheelSpins)]"));
assert.ok(remote.includes("ChangeAllPlayerWheelState(admin, reset: false)"));
assert.ok(remote.includes("ChangeAllPlayerWheelState(admin, reset: true)"));
assert.ok(remote.includes("db.Characters"));
assert.ok(commandAccess.includes('{ AdminCommands.WheelMinute, 7 }'));
assert.ok(commandAccess.includes('{ AdminCommands.ResetWheelSpins, 7 }'));

if (failed) {
    console.error("FAIL", failed);
    process.exit(1);
}
console.log("OK cases=3 assets present prices intact");
