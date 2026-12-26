const fs = require("fs");
const path = require("path");

let markup = fs.readFileSync(path.join(__dirname, "policeDispatcherMarkup.html"), "utf8");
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

const html = `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Планшет LSPD</title>
<link rel="stylesheet" href="../css/fonts.css">
<link rel="stylesheet" href="../Menu/UI/style.css">
<link rel="stylesheet" href="../css/help.css">
<style>
html, body {
    margin: 0;
    width: 100%;
    height: 100%;
    overflow: hidden;
    background: rgba(0, 0, 0, 0.35);
    user-select: none;
}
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
</style>
<script src="../js/stubs.js"></script>
<script src="../lib/jquery.js"></script>
<script src="../lib/vue.js"></script>
</head>
<body scroll="no" style="overflow: hidden;">
${markup.replace(/Menu\/UI\/Police\//g, "../Menu/UI/Police/")}
<script src="../FracMenu/js/menuManager.js"></script>
<script src="js/tabletMockData.js"></script>
<script src="js/policeTablet.js"></script>
<script>
if (typeof factionPoliceDispatcherMenu !== "undefined") {
    factionPoliceDispatcherMenu.load(getPoliceTabletMockLoadData());
}
</script>
</body>
</html>
`;

fs.writeFileSync(path.join(__dirname, "tablet.html"), html);
console.log("built tablet.html");
