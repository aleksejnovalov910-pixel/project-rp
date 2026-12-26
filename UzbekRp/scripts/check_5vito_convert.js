// ponytail: one runnable check ? convertClientToItem guards must not explode CEF
function convertClientToItem(a) {
  if (!a || !Array.isArray(a)) return null;
  let raw = a[9];
  if (typeof raw === "string") {
    try { raw = JSON.parse(raw); } catch (e) { raw = {}; }
  }
  if (!raw || typeof raw !== "object") raw = {};
  const c = { type: a[1], data: Object.assign({}, raw) };
  if (c.type === "VEHICLE") {
    c.data.modsInfo = [];
    const mods = Array.isArray(c.data.mods) ? c.data.mods.slice(0, 32) : [];
    for (const d of mods) {
      if (!d || d.length < 2) continue;
      c.data.modsInfo.push([String(d[0]), d[1]]);
    }
  } else if (c.type === "HOUSE" || c.type === "APT" || c.type === "BIZ") {
    c.data.street = c.data.street || c.data.className || c.data.typeName || "";
  }
  return c;
}
function assert(cond, msg) { if (!cond) throw new Error(msg); }
assert(convertClientToItem(null) === null, "null");
assert(convertClientToItem("x") === null, "string");
assert(convertClientToItem([1, "VEHICLE", "x", 1, 0, 0, "o", "1", 1, null]).data.modsInfo, "null data");
assert(convertClientToItem([1, "HOUSE", "x", 1, 0, 0, "o", "1", 1, { className: "Eco" }]).data.street === "Eco", "street");
const huge = { mods: Array.from({ length: 200 }, (_, i) => [0, i]) };
assert(convertClientToItem([1, "VEHICLE", "x", 1, 0, 0, "o", "1", 1, huge]).data.modsInfo.length === 32, "mods cap");
console.log("check_5vito_convert: OK");
