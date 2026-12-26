const fs = require("fs");
const body = fs.readFileSync("tools/wiki-map-dump/9978.js", "utf8");
const flight = fs.readFileSync("tools/wiki-map-dump/flight.txt", "utf8");
for (const k of ["green_zone", "GREEN_ZONE", "greenzone", "isHard", "category:\"green"]) {
  console.log(k, "js", body.split(k).length - 1, "flight", flight.split(k).length - 1);
}
// Find zone loading - search for category:"green_zone"
let i = 0, n = 0;
while ((i = body.indexOf("green_zone", i)) >= 0 && n < 8) {
  console.log("---", i, body.slice(i - 80, i + 120).replace(/\n/g, " "));
  i += 10; n++;
}
// List map/data files referenced
const hits = body.match(/\/map\/data\/[a-zA-Z0-9_\-\.]+/g) || [];
console.log("map data files", [...new Set(hits)]);
// Check if zones embedded as big poly arrays
const polyCount = (body.match(/poly:\[/g) || []).length;
console.log("poly arrays in js", polyCount);