// ponytail: club shop Damp MenuManager path + Bahama coords
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");

function fail(msg) { console.error("FAIL:", msg); process.exit(1); }

const clubmenu = fs.readFileSync(path.join(root, "src_client/player/clubmenu.js"), "utf8");
const fab = fs.readFileSync(path.join(root, "dotnet/resources/NeptuneEvo/Fractions/Fabrication.cs"), "utf8");
const shopJs = fs.readFileSync(path.join(root, "client_packages/cef/ClubShop/club_shop.js"), "utf8");
const shopHtml = fs.readFileSync(path.join(root, "client_packages/cef/ClubShop/index.html"), "utf8");

if (!clubmenu.includes("package://cef/ClubShop/index.html")) fail("clubmenu must open ClubShop CEF");
if (!clubmenu.includes("menuManager_menu_open")) fail("clubmenu must use menuManager_menu_open");
if (!clubmenu.includes("isClubShopOpen")) fail("clubmenu must export isClubShopOpen");
if (!shopJs.includes("MenuManager(\"club_shop\"")) fail("ClubShop js must register club_shop MenuManager");
if (!shopHtml.includes("PlayerMenu/Menu/UI/Inventory/Items")) fail("ClubShop html must use PlayerMenu item icons");
if (!fab.includes("-1392.80f") || !fab.includes("-607.63f") || !fab.includes("30.32f"))
  fail("Bahama BuyPoints must be at -1392.80, -607.63, 30.32");
if (!fab.includes("snapToGround: false")) fail("BuyPoints markers must not snap outdoors");

console.log("ok: damp club_shop + bahama coords");