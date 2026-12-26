/**
 * Smoke: site-wheel button unlocks when spinTime hits 0 + canvas spin path.
 * Run: node scripts/check-luckywheel-timer.js
 */
const assert = require("assert");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const dataJs = fs.readFileSync(path.join(root, "client_packages/interface/lifehud/CasinoMenu/casinoWheelData.js"), "utf8");
const fixJs = fs.readFileSync(path.join(root, "client_packages/interface/lifehud/CasinoMenu/luckywheelFix.js"), "utf8");
const html = fs.readFileSync(path.join(root, "client_packages/interface/lifehud/CasinoMenu/luckywheel.html"), "utf8");
const client = fs.readFileSync(path.join(root, "src_client/casino/luckyWheel/index.js"), "utf8");
const server = fs.readFileSync(path.join(root, "dotnet/resources/NeptuneEvo/NewCasino/LuckyWheel/LuckyWheel.cs"), "utf8");

assert.ok(dataJs.includes("vueApp.spin = spinTime > 0"), "cooldown spin flag must follow spinTime");
assert.ok(dataJs.includes("vueApp.spin = false"), "timer must clear spin");
assert.ok(fixJs.includes("spinType === 0 && this.spinTime > 0"), "block only by timer, not sticky spin");
assert.ok(html.includes("spinTime > 0 ? formatTime(spinTime)"), "button shows timer, not forever-tomorrow");
assert.ok(html.includes('id="luckyWheelSpin"'), "must have spin wrapper");
assert.ok(html.includes("luckywheel-stage"), "must center without ancestor transform");
// Rotation is a per-frame inline transform on the wrapper; no canvas, no CSS transition.
assert.ok(/wrap\.style\.transform = css/.test(fixJs), "must rotate the wrapper per frame");
assert.ok(fixJs.includes('wrap.style.transition = "none"'), "must not hand the spin to a CSS transition");
assert.ok(!fixJs.includes("drawImage"), "canvas redraw path must be gone");
assert.ok(!html.includes("drawImage"), "inline fallback must not canvas-draw either");
assert.ok(html.includes("luckywheelFix.js?v=26"), "cache-bust wheel fix");
assert.ok(client.includes("global.loggedin"), "physical wheel uses global.loggedin");
assert.ok(!server.includes('PlayAnimation("rcmcollect_paperleadinout@'), "server must not override wheel anim");
assert.ok(server.includes("DonateCasinoMenu.SaveWheelFlags"), "persist IsLucky after casino spin");

// Spin must start on click, not after the server answer (that made the wheel look dead).
const taskSpinBody = /const patchedTaskSpin = async function[\s\S]*?\n        \};/.exec(fixJs)[0];
const startAt = taskSpinBody.indexOf("startWheelSpin()");
const requestAt = taskSpinBody.indexOf('getAsync("server_casino_site_spin"');
assert.ok(startAt !== -1 && requestAt !== -1, "must spin and must ask the server");
assert.ok(startAt < requestAt, "spin + sound must start before the server round-trip");
// The wheel mp3 is an unfetched git-lfs pointer, so ticks must be synthesized instead.
const mp3 = path.join(root, "client_packages/interface/lifehud/CasinoMenu/sounds/casino_luckywheel.mp3");
assert.ok(
    !fs.existsSync(mp3) || fs.readFileSync(mp3, "latin1").startsWith("version https://git-lfs"),
    "if the real mp3 was pulled, the asset path can come back"
);
assert.ok(fixJs.includes("createOscillator"), "spin must make sound without an asset");
assert.ok(!fixJs.includes("files.gta5rp.com"), "dead CDN fallback must be gone");
assert.ok(!html.includes("casino_luckywheel.mp3"), "missing mp3 must not be referenced");
assert.ok(fixJs.includes("playTick(0.9)"), "click must be audible immediately");
assert.ok(fixJs.includes("SETTLE_MIN_TURNS = 2"), "settle must stay short (2 turns)");
assert.ok(fixJs.includes("SETTLE_MS = 4500"), "settle must stay ~4.5s");
assert.ok(fixJs.includes("FREE_SPIN_DEG_PER_SEC = 280"), "free spin must not race");

// One click must not award twice (trigger timeout + RPC retry → DP banner + car in F10).
const uiJs = fs.readFileSync(path.join(root, "client_packages/interface/lifehud/CasinoMenu/UI/script.js"), "utf8");
assert.ok(uiJs.includes("rpcOnly"), "paid spins use RPC only");
assert.ok(uiJs.includes('event === "server_casino_site_spin"'), "wheel spin in rpcOnly");
assert.ok(uiJs.includes('event === "server_gRoulette_spin"'), "case spin in rpcOnly");
assert.ok(uiJs.includes('server_gRoulette_spin" ? 60000'), "case spin timeout must outlive slow gift inserts");

// VIP button must say why it is locked instead of a flat "Недоступно".
const wheelServer = fs.readFileSync(path.join(root, "dotnet/resources/NeptuneEvo/Players/DonateCasinoMenu.cs"), "utf8");
assert.ok(wheelServer.includes("SiteWheelSpinning"), "server must lock concurrent site spins");
assert.ok(
    wheelServer.indexOf("CasinoSiteWheelAt = DateTime.Now") <
        wheelServer.indexOf("ApplySiteWheelPrize(player, sector"),
    "cooldown must be reserved before granting the prize"
);
assert.ok(wheelServer.includes("vipReason"), "server must report the VIP lock reason");
assert.ok(html.includes("spinVipReason || 'Недоступно'"), "button must show the reason");
assert.ok(html.includes('spinVipReason: ""'), "reason must exist in Vue data");
assert.ok(dataJs.includes("vueApp.spinVipReason"), "injected payload must carry the reason");
assert.ok(fixJs.includes("abortWheelSpin"), "a rejected spin must stop the wheel");
assert.ok(html.includes("window.startWheelSpin"), "inline fallback must spin first too");
assert.ok(fixJs.includes("client.casinoMenu.wheelHudRefresh"), "HUD cooldown must update right after a spin");

const hudCore = fs.readFileSync(path.join(root, "client_packages/interface/lifehud/js/hudCore.js"), "utf8");
const fmt = /luckyWheelTimeFormat\(\)\{[\s\S]*?\}/.exec(hudCore)[0];
assert.ok(!fmt.includes("a%60"), "HUD timer must stay HH:MM, no seconds");
assert.ok(fmt.includes("Math.ceil"), "round minutes up so a locked wheel never reads 00:00");

// HH:MM with minutes rounded up: never 00:00 while the cooldown is still running.
const pad = (n) => (n < 10 ? "0" + n : String(n));
const hudFmt = (sec) => {
    let h = Math.floor(sec / 3600);
    let m = Math.ceil((sec % 3600) / 60);
    if (m === 60) { h++; m = 0; }
    return pad(h) + ":" + pad(m);
};
assert.strictEqual(hudFmt(1), "00:01", "one second left must not read 00:00");
assert.strictEqual(hudFmt(59), "00:01");
assert.strictEqual(hudFmt(3600), "01:00");
assert.strictEqual(hudFmt(3599), "01:00");
assert.strictEqual(hudFmt(14400), "04:00", "the 4h cooldown must read 04:00");

// Settle target must land the requested sector under the top pointer, after extra turns.
const SECTOR_DEGREES = 18;
const MIN_TURNS = 2; // SETTLE_MIN_TURNS in luckywheelFix.js
for (const angle of [0, -37.5, -540, -7231.4]) {
    for (const sec of [0, 1, 7, 19]) {
        const offset = SECTOR_DEGREES * sec;
        const minAngle = angle - MIN_TURNS * 360;
        const turns = Math.ceil((-minAngle - offset) / 360);
        const to = -(turns * 360 + offset);
        assert.ok(to <= minAngle, `must add at least ${MIN_TURNS} turns (angle=${angle} sec=${sec})`);
        assert.strictEqual(((-to % 360) + 360) % 360, offset, `sector ${sec} must end under the pointer`);
    }
}

console.log("OK luckywheel timer + instant spin + settle math");
