const fs = require("fs");
const body = fs.readFileSync("tools/wiki-map-dump/9978.js", "utf8");
function parseValue(s, idx) {
  while (/\s/.test(s[idx])) idx++;
  if (s.slice(idx, idx + 2) === "!0") return { val: true, idx: idx + 2 };
  if (s.slice(idx, idx + 2) === "!1") return { val: false, idx: idx + 2 };
  if (s.slice(idx, idx + 3) === "NaN") return { val: null, idx: idx + 3 };
  if (s[idx] === "[") {
    const arr = []; idx++;
    while (true) {
      while (/\s/.test(s[idx]) || s[idx] === ",") idx++;
      if (s[idx] === "]") return { val: arr, idx: idx + 1 };
      const r = parseValue(s, idx); arr.push(r.val); idx = r.idx;
    }
  }
  if (s[idx] === "{") {
    const obj = {}; idx++;
    while (true) {
      while (/\s/.test(s[idx]) || s[idx] === ",") idx++;
      if (s[idx] === "}") return { val: obj, idx: idx + 1 };
      let key; const q = s[idx];
      if (q === '"' || q === "'") {
        let j = idx + 1, k = "";
        while (s[j] !== q) { if (s[j] === "\\") { k += s[j + 1]; j += 2; } else { k += s[j]; j++; } }
        key = k; idx = j + 1;
      } else { let j = idx; while (/[A-Za-z0-9_]/.test(s[j])) j++; key = s.slice(idx, j); idx = j; }
      while (/\s/.test(s[idx])) idx++; idx++;
      const r = parseValue(s, idx); obj[key] = r.val; idx = r.idx;
    }
  }
  if (s[idx] === '"' || s[idx] === "'") {
    const q = s[idx]; let j = idx + 1, k = "";
    while (s[j] !== q) { if (s[j] === "\\") { k += s[j + 1]; j += 2; } else { k += s[j]; j++; } }
    return { val: k, idx: j + 1 };
  }
  if (s.slice(idx, idx + 4) === "true") return { val: true, idx: idx + 4 };
  if (s.slice(idx, idx + 5) === "false") return { val: false, idx: idx + 5 };
  if (s.slice(idx, idx + 4) === "null") return { val: null, idx: idx + 4 };
  let j = idx; if (s[j] === "-") j++; while (/[0-9.]/.test(s[j])) j++;
  if (j > idx && (s[j] === "e" || s[j] === "E")) { j++; if (s[j] === "+" || s[j] === "-") j++; while (/[0-9]/.test(s[j])) j++; }
  if (j > idx) return { val: Number(s.slice(idx, j)), idx: j };
  throw new Error("fail @" + idx + " " + s.slice(idx, idx + 40));
}
const startMark = 'let _=[...[';
const endMark = '].map(e=>({...e,category:"green_zone"}))';
const start = body.indexOf(startMark) + startMark.length - 1; // at [
const end = body.indexOf(endMark);
console.log(start, end, end - start);
const arr = parseValue(body, start).val;
const withCat = arr.map((e) => ({ ...e, category: "green_zone" }));
fs.writeFileSync("tools/wiki-map-dump/green-zones.json", JSON.stringify(withCat, null, 2));
console.log("zones", withCat.length);
console.log(withCat.slice(0, 15).map((z) => z.name));