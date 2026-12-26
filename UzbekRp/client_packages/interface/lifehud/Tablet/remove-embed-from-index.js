const fs = require("fs");
const path = require("path");

const indexPath = path.join(__dirname, "../index.html");
let html = fs.readFileSync(indexPath, "utf8");
const start = html.indexOf("<style>\n    .factionPoliceDispatcher-list-item");
const marker = "\n\n</div>\n<script src=\"Notify/notify.js\">";
const end = html.indexOf(marker);
if (start < 0 || end < 0) {
    console.error("markers missing", start, end);
    process.exit(1);
}
html =
    html.slice(0, start) +
    '\n<div id="policeTabletHost" style="display:none;position:fixed;inset:0;z-index:210;pointer-events:none;">\n<iframe id="policeTabletIframe" title="Планшет" style="width:100%;height:100%;border:0;background:transparent;"></iframe>\n</div>\n' +
    html.slice(end);
html = html.replace(
    '  <script src="Tablet/js/tabletMockData.js"></script>\n  <script src="Tablet/js/policeTablet.js"></script>\n',
    ""
);
fs.writeFileSync(indexPath, html);
console.log("removed embedded police from index.html");
