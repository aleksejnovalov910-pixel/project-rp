const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const cfg = fs.readFileSync(path.join(root, "dotnet/resources/NeptuneEvo/Organizations/OfficeBuy/OfficeBuyConfig.cs"), "utf8");
const block = cfg.match(/Id = OrgOfficeBuilding\.TotalBankersBc[\s\S]*?BlipColor = \d+/);
if (!block) { console.error("FAIL: TotalBankersBc block"); process.exit(1); }
if (!block[0].includes("BlipSprite = 826")) { console.error("FAIL: sprite 826"); process.exit(1); }
if (!block[0].includes("BlipColor = 1")) { console.error("FAIL: color red(1)"); process.exit(1); }
console.log("check-total-bankers-blip: ok");