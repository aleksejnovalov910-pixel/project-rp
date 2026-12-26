const fs = require("fs");
const path = require("path");

const indexPath = path.join(__dirname, "../index.html");
const markupPath = path.join(__dirname, "policeDispatcherMarkup.html");

let markup = fs.readFileSync(markupPath, "utf8");
markup = markup
    .replace(/@click="currentMenu\.close\(\)"/g, '@click="tabletClose()"')
    .replace(
        /@click="rpc\.triggerServer\('server_faction_police_dispatcher_selectCall', e\.id\);"/g,
        '@click="selectCall(e.id);"'
    )
    .replace(
        /v-on:click="rpc\.triggerServer\('server_policeCall_sendCode', 0\); openCodeModal = -1;"/g,
        'v-on:click="sendPoliceCode(0)"'
    )
    .replace(
        /v-on:click="rpc\.triggerServer\('server_policeCall_sendCode', 1\); openCodeModal = -1;"/g,
        'v-on:click="sendPoliceCode(1)"'
    )
    .replace(
        /v-on:click="rpc\.triggerServer\('server_policeCall_sendCode', 2\); openCodeModal = -1;"/g,
        'v-on:click="sendPoliceCode(2)"'
    )
    .replace(
        /v-on:click="rpc\.triggerServer\('server_policeCall_sendCode', 3\); openCodeModal = -1;"/g,
        'v-on:click="sendPoliceCode(3)"'
    )
    .replace(
        /v-on:click="rpc\.triggerServer\('server_policeCall_cancel'\); openCodeModal = -1;"/g,
        'v-on:click="cancelPoliceCall()"'
    );

const style = `<style>
    .factionPoliceDispatcher-list-item {
        display: flex;
        padding-bottom: 25px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.2);
    }
    .factionPoliceDispatcher.menu-input-block {
        background: #fff;
        border: none;
        border-radius: 7.5px;
        padding: 5px;
    }
    .factionPoliceDispatcher-textBtn {
        text-decoration: underline;
        cursor: pointer;
    }
    #embeddedMenus #faction,
    #embeddedMenus #organization,
    #embeddedMenus #playerDocumentMenu,
    #embeddedMenus #faction_police_dispatcher {
        display: none;
    }
    #embeddedMenus.menu-faction #faction,
    #embeddedMenus.menu-organization #organization,
    #embeddedMenus.menu-documents #playerDocumentMenu,
    #embeddedMenus.menu-tablet #faction_police_dispatcher {
        display: block;
    }
</style>

`;

let html = fs.readFileSync(indexPath, "utf8");
const start = html.indexOf("<style>\n    .factionPoliceDispatcher-list-item");
const end = html.indexOf("</div>\n\n</div>\n<script src=\"Notify/notify.js\">");
if (start < 0 || end < 0) {
    console.error("markers not found", start, end);
    process.exit(1);
}
html = html.slice(0, start) + style + markup + "\n\n</div>\n<script src=\"Notify/notify.js\">" + html.slice(end + "</div>\n\n</div>\n<script src=\"Notify/notify.js\">".length);
fs.writeFileSync(indexPath, html);
fs.writeFileSync(path.join(__dirname, "policeDispatcher.fragment.html"), markup);
console.log("patched index.html");
