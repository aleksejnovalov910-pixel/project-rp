const fs = require("fs");
const path = require("path");
const html = fs.readFileSync(path.join(__dirname, "map-downtown.html"), "utf8");

// Concatenate all RSC flight string chunks from self.__next_f.push([1,"..."])
const parts = [];
const re = /self\.__next_f\.push\(\[1,"((?:\\.|[^"\\])*)"\]\)/g;
let m;
while ((m = re.exec(html))) {
  // unescape JS string literal
  const unescaped = JSON.parse('"' + m[1] + '"');
  parts.push(unescaped);
}
const flight = parts.join("");
fs.writeFileSync(path.join(__dirname, "flight.txt"), flight);
console.log("flight len", flight.length, "parts", parts.length);

const needle = "initialServerData\":";
let i0 = flight.indexOf(needle);
if (i0 < 0) {
  i0 = flight.indexOf("initialServerData");
  console.log("alt context", JSON.stringify(flight.slice(i0, i0 + 60)));
}
console.log("i0", i0);
const brace = flight.indexOf("{", i0);
function extractObject(s, start) {
  let depth = 0, inStr = false, esc = false;
  for (let j = start; j < s.length; j++) {
    const c = s[j];
    if (inStr) {
      if (esc) { esc = false; continue; }
      if (c === "\\") { esc = true; continue; }
      if (c === '"') { inStr = false; continue; }
      continue;
    }
    if (c === '"') { inStr = true; continue; }
    if (c === "{") depth++;
    else if (c === "}") { depth--; if (depth === 0) return s.slice(start, j + 1); }
  }
  throw new Error("unclosed depth=" + depth);
}
const raw = extractObject(flight, brace);
const data = JSON.parse(raw);
fs.writeFileSync(path.join(__dirname, "server-downtown.json"), JSON.stringify(data, null, 2));
console.log("keys", Object.keys(data));
for (const k of Object.keys(data)) {
  const v = data[k];
  console.log(k, Array.isArray(v) ? v.length : typeof v);
}
console.log("apts", (data.apartmentHouses || []).length);
console.log(JSON.stringify((data.apartmentHouses || []).slice(0, 8), null, 2));