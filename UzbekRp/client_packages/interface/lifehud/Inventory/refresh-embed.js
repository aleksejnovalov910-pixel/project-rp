const fs = require("fs");
const indexPath = "e:/Ha4estik/gta5rp interface/LifeHud/index.html";
const fragPath = "e:/Ha4estik/gta5rp interface/LifeHud/Inventory/inventory.fragment.html";
let html = fs.readFileSync(indexPath, "utf8");
const frag = fs.readFileSync(fragPath, "utf8");
const start = html.indexOf('<div id="inventoryWrapper">');
const end = html.indexOf('<div id="shop247Wrapper">');
if (start === -1 || end === -1) {
    throw new Error("markers not found");
}
html = html.slice(0, start) + '<div id="inventoryWrapper">\n' + frag + "\n</div>\n" + html.slice(end);
fs.writeFileSync(indexPath, html);
console.log("refreshed inventory embed");
