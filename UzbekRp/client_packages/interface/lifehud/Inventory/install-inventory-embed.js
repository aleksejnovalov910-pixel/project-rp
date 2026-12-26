const fs = require("fs");
const indexPath = "e:/Ha4estik/gta5rp interface/LifeHud/index.html";
const fragPath = "e:/Ha4estik/gta5rp interface/LifeHud/Inventory/inventory.fragment.html";
let html = fs.readFileSync(indexPath, "utf8");
if (html.includes("inventoryWrapper")) {
    console.log("already installed");
    process.exit(0);
}
const frag = fs.readFileSync(fragPath, "utf8");
if (!html.includes("Inventory/inventory.css")) {
    html = html.replace(
        '<link rel="stylesheet" href="24_7Shop/shop247.css">',
        '<link rel="stylesheet" href="24_7Shop/shop247.css">\n  <link rel="stylesheet" href="Inventory/inventory.css">'
    );
}
const insert = '\n<div id="inventoryWrapper">\n' + frag + "\n</div>\n";
const marker = '<div id="shop247Wrapper">';
html = html.replace(marker, insert + marker);
html = html.replace(
    '<script src="24_7Shop/shop247.js"></script>',
    '<script src="24_7Shop/shop247.js"></script>\n  <script src="Inventory/inventoryMockData.js"></script>\n  <script src="Inventory/inventory.js"></script>'
);
fs.writeFileSync(indexPath, html);
console.log("installed");
