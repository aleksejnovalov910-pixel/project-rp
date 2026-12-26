const fs = require("fs");
const indexPath = "e:/Ha4estik/gta5rp interface/LifeHud/index.html";
const fragPath = "e:/Ha4estik/gta5rp interface/LifeHud/24_7Shop/shop247.fragment.html";
let html = fs.readFileSync(indexPath, "utf8");
if (html.includes("shop247Wrapper")) {
    console.log("already installed");
    process.exit(0);
}
const frag = fs.readFileSync(fragPath, "utf8");
const block =
    '\n<link rel="stylesheet" href="24_7Shop/shop247.css">\n' +
    (html.includes('ConfirmMenu/confirmMenu.css"') ? "" : "");
if (!html.includes("24_7Shop/shop247.css")) {
    html = html.replace(
        '<link rel="stylesheet" href="ConfirmMenu/confirmMenu.css">',
        '<link rel="stylesheet" href="ConfirmMenu/confirmMenu.css">\n  <link rel="stylesheet" href="24_7Shop/shop247.css">'
    );
}
const insert =
    '\n<div id="shop247Wrapper">\n' + frag + "\n</div>\n";
const marker = '<script src="Notify/notify.js"></script>';
if (!html.includes(marker)) {
    throw new Error("marker not found");
}
html = html.replace(marker, insert + marker);
html = html.replace(
    "#hudElement #vehicleSpeedBlock,",
    "#hudElement #vehicleSpeedBlock,\n    #hudElement #shop247Wrapper,"
);
html = html.replace(
    '<script src="Tablet/js/policeTablet.js"></script>',
    '<script src="Tablet/js/policeTablet.js"></script>\n  <script src="24_7Shop/shop247MockData.js"></script>\n  <script src="24_7Shop/shop247.js"></script>'
);
fs.writeFileSync(indexPath, html);
console.log("installed");
