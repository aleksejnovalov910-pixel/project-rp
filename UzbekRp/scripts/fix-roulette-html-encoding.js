const fs = require("fs");
const path = require("path");
const gamePath = path.join(__dirname, "..", "client_packages/interface/lifehud/CasinoMenu/roulette.html");
const dumpPath = "C:/Users/Admin/Desktop/\u041c\u0435\u043d\u044e-\u043a\u0435\u0439\u0441\u043e\u0432/roulette.html";
let html = fs.readFileSync(gamePath, "utf8");
const dump = fs.readFileSync(dumpPath, "utf8");

// Pull clean Russian labels from dump by matching button/click labels via structure.
function pick(dumpRe, fallback) {
  const m = dump.match(dumpRe);
  return m ? m[1] : fallback;
}

const labels = {
  loading: pick(/>(\u0417\u0430\u0433\u0440\u0443\u0437\u043a\u0430 \u043a\u0435\u0439\u0441\u043e\u0432\.\.\.)</, "\u0417\u0430\u0433\u0440\u0443\u0437\u043a\u0430 \u043a\u0435\u0439\u0441\u043e\u0432..."),
  wait: pick(/>(\u041f\u043e\u0434\u043e\u0436\u0434\u0438\u0442\u0435 [^\n<]+)</, "\u041f\u043e\u0434\u043e\u0436\u0434\u0438\u0442\u0435 \u043d\u0435\u0441\u043a\u043e\u043b\u044c\u043a\u043e \u0441\u0435\u043a\u0443\u043d\u0434"),
  balance: "\u0412\u0430\u0448 \u0431\u0430\u043b\u0430\u043d\u0441:",
  topup: "\u041f\u043e\u043f\u043e\u043b\u043d\u0438\u0442\u044c",
  myPrizes: "\u041c\u043e\u0438 \u043f\u0440\u0438\u0437\u044b",
  back: "\u041d\u0430\u0437\u0430\u0434",
  open: "\u041e\u0442\u043a\u0440\u044b\u0442\u044c",
  possible: "\u0412\u043e\u0437\u043c\u043e\u0436\u043d\u044b\u0435 \u043f\u0440\u0438\u0437\u044b",
  spin1: "\u041a\u0440\u0443\u0442\u0438\u0442\u044c x1",
  spin2: "\u041a\u0440\u0443\u0442\u0438\u0442\u044c x2",
  spin3: "\u041a\u0440\u0443\u0442\u0438\u0442\u044c x3",
  spin5: "\u041a\u0440\u0443\u0442\u0438\u0442\u044c x5",
  spinFor: "\u041a\u0440\u0443\u0442\u0438\u0442\u044c \u0437\u0430:",
  instant: "\u041c\u043e\u043c\u0435\u043d\u0442\u0430\u043b\u044c\u043d\u0430\u044f \u043f\u0440\u043e\u043a\u0440\u0443\u0442\u043a\u0430",
  noPrizes: "\u041d\u0435\u0442 \u0441\u043e\u0445\u0440\u0430\u043d\u0451\u043d\u043d\u044b\u0445 \u043f\u0440\u0438\u0437\u043e\u0432.",
  take: "\u0417\u0430\u0431\u0440\u0430\u0442\u044c \u043f\u0440\u0438\u0437",
  defer: "\u041e\u0442\u043b\u043e\u0436\u0438\u0442\u044c \u0432 F10",
  sell: "\u041f\u0440\u043e\u0434\u0430\u0442\u044c",
  takeContinue: "\u0417\u0430\u0431\u0440\u0430\u0442\u044c \u0438 \u043f\u0440\u043e\u0434\u043e\u043b\u0436\u0438\u0442\u044c",
  cont: "\u041f\u0440\u043e\u0434\u043e\u043b\u0436\u0438\u0442\u044c",
  tip: "\u041f\u043e\u0441\u043b\u0435 \u0432\u044b\u0438\u0433\u0440\u044b\u0448\u0430 \u0437\u0430\u043a\u0440\u043e\u0439\u0442\u0435 \u043e\u043a\u043d\u043e \u0438\u043b\u0438 \u043d\u0430\u0436\u043c\u0438\u0442\u0435 \u00ab\u041f\u0440\u043e\u0434\u043e\u043b\u0436\u0438\u0442\u044c\u00bb \u2014 \u043f\u0440\u0438\u0437 \u043e\u0441\u0442\u0430\u043d\u0435\u0442\u0441\u044f \u0437\u0434\u0435\u0441\u044c.",
};

// Match mojibake by replacing any sequence that starts with typical double-encoded Cyrillic marker Р
// using dump-known replacements via regex on known ASCII-safe patterns in attributes.
const repl = [
  [/Р—Р°РіСЂСѓР·РєР° РєРµР№СЃРѕРІ\.\.\./g, labels.loading],
  [/РџРѕРґРѕР¶РґРёС‚Рµ РЅРµСЃРєРѕР»СЊРєРѕ СЃРµРєСѓРЅРґ/g, labels.wait],
  [/Р’Р°С€ Р±Р°Р»Р°РЅСЃ:/g, labels.balance],
  [/РџРѕРїРѕР»РЅРёС‚СЊ/g, labels.topup],
  [/РњРѕРё РїСЂРёР·С‹/g, labels.myPrizes],
  [/РќР°Р·Р°Рґ/g, labels.back],
  [/РћС‚РєСЂС‹С‚СЊ/g, labels.open],
  [/Р’РѕР·РјРѕР¶РЅС‹Рµ РїСЂРёР·С‹/g, labels.possible],
  [/РљСЂСѓС‚РёС‚СЊ x1/g, labels.spin1],
  [/РљСЂСѓС‚РёС‚СЊ x2/g, labels.spin2],
  [/РљСЂСѓС‚РёС‚СЊ x3/g, labels.spin3],
  [/РљСЂСѓС‚РёС‚СЊ x5/g, labels.spin5],
  [/РљСЂСѓС‚РёС‚СЊ Р·Р°:/g, labels.spinFor],
  [/РњРѕРјРµРЅС‚Р°Р»СЊРЅР°СЏ РїСЂРѕРєСЂСѓС‚РєР°/g, labels.instant],
  [/РќРµС‚ СЃРѕС…СЂР°РЅС‘РЅРЅС‹С… РїСЂРёР·РѕРІ\./g, labels.noPrizes],
  [/Р—Р°Р±СЂР°С‚СЊ РїСЂРёР·/g, labels.take],
  [/РћС‚Р»РѕР¶РёС‚СЊ РІ F10/g, labels.defer],
  [/РџСЂРѕРґР°С‚СЊ/g, labels.sell],
  [/Р—Р°Р±СЂР°С‚СЊ Рё РїСЂРѕРґРѕР»Р¶РёС‚СЊ/g, labels.takeContinue],
  [/РџСЂРѕРґРѕР»Р¶РёС‚СЊ/g, labels.cont],
  [/РџРѕСЃР»Рµ РІС‹РёРіСЂС‹С€Р°[^<\n]*/g, labels.tip],
];

let n = 0;
for (const [re, to] of repl) {
  const before = html;
  html = html.replace(re, to);
  if (html !== before) n++;
}

fs.writeFileSync(gamePath, html);
const ok = html.includes(labels.loading) && html.includes(labels.take) && html.includes(labels.spin1);
console.log(JSON.stringify({ replaced: n, ok, stillGarbled: /Р—Р°РіСЂ/.test(html) }));
if (!ok) process.exit(1);
