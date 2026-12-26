/**
 * Smoke: HUD survives chat/G-menu, spawn preview has a real camera,
 * org group save is honest, family war is opt-in.
 * Run: node scripts/check-hud-spawn-org-fixes.js
 */
const assert = require("assert");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

const menus = read("src_client/player/menus.js");
const cef = read("src_client/utils/cef.js");
const render = read("src_client/player/render.js");
const hudVis = read("src_cef/src/lifehud/hudVisibility.js");
const hudChrome = read("src_cef/src/lifehud/hud-chrome.scss");
const cefBoot = read("src_client/lifehud/cefBoot.js");
const spawn = read("src_client/player/spawnMenu.js");
const names = read("src_client/table/name.js");
const orgManager = read("dotnet/resources/NeptuneEvo/Organizations/Manager.cs");
const rankRepo = read("dotnet/resources/NeptuneEvo/Organizations/Table/Rank/Repository.cs");
const famEvents = read("dotnet/resources/NeptuneEvo/Organizations/FamilyMainMenu/Events.cs");
const famMenuUi = read("client_packages/FamilyMainMenu/playerFamily_mainMenu.js");
const orgMenuUi = read("client_packages/interface/lifehud/OrgMenu/js/orgMenu.js");
const embeddedMenus = read("client_packages/interface/lifehud/embedded-menus.html");
const embeddedMenusSource = read("src_cef/src/lifehud/assets/embedded-menus.html");
const fractionMenuClient = read("src_client/lifehud/fractionMenu.js");
const inventorySlot = read("src_cef/src/views/player/menu/elements/inventory/slot.svelte");
const inventoryUi = read("src_cef/src/views/player/menu/elements/inventory/inventory.svelte");
const familyMainClient = read("src_client/table/familyMainMenu.js");
const adminConsole = read("client_packages/cef/AdminConsole/js/clientConsole.js");
const familyMenuStyle = read("client_packages/FamilyMainMenu/UI/style.css");
const fractionMenuStyle = read("client_packages/interface/lifehud/FracMenu/css/menu.css");
const organizationMenuStyle = read("client_packages/interface/lifehud/OrgMenu/css/menu.css");
const factionClothesBridge = read("src_client/lifehud/factionClothesBridge.js");
const factionGovLockerBridge = read("src_client/lifehud/factionGovLockerBridge.js");

// 1 + 2. chat / G-menu must not leave a stale menuOpened that strips HUD every frame
const closeBody = menus.slice(menus.indexOf("global.menuClose = function"));
const clearAt = closeBody.indexOf("global.menuOpened = false;");
const guardAt = closeBody.indexOf("if (global.isPopup) return;");
assert.ok(clearAt !== -1 && guardAt !== -1, "menuClose must still clear menuOpened and guard popups");
assert.ok(clearAt < guardAt, "menuOpened must be cleared before the isPopup early return");
assert.ok(hudVis.includes("chat-input-open"), "CEF must keep LifeHUD while chat input is open");
assert.ok(hudVis.includes("lifehud-gmenu-open"), "CEF must keep LifeHUD while G menu is open");
assert.ok(
    cef.includes("global.lifeHudKeepHudWhileMenu && !global.lifeHudGMenuOpen"),
    "G menu lives in main CEF, so the overlay-browser guard must not disable its mouse input"
);
assert.ok(
    !/case "player":[\s\S]{0,160}mp\.gui\.cursor\.visible = true/.test(render)
    && !/case "vehicle":[\s\S]{0,100}mp\.gui\.cursor\.visible = true/.test(render),
    "G bind must not expose the cursor before a menu successfully opens"
);
const loginBoot = /function lifeHudBeginLoginBoot\(\) \{[\s\S]*?\r?\n\}/.exec(cefBoot)[0];
assert.ok(
    !/showhud\s*=\s*false|isHudVisible\s*\(false\)|syncLifeHudVisibility\(false\)/.test(loginBoot),
    "CEF boot must not hide the HUD after auth has already chosen its login/spawn state"
);
assert.ok(
    (inventorySlot.match(/itemsInfo\[item\.ItemId\] \|\| itemsInfo\[ItemId\.Debug\]/g) || []).length === 2,
    "an unknown inventory ItemId must use fallback metadata instead of crashing the whole HUD"
);

// 3. spawn preview uses GTA's original PLAYER_SWITCH sky transition
assert.ok(!spawn.includes("mp.cameras.new"), "spawn preview must not replace the native sky camera");
assert.ok(spawn.includes("0xAAB3200ED59016BC"), "spawn preview must use SWITCH_OUT_PLAYER");
assert.ok(spawn.includes("0xD8295AF639FD9CB8"), "spawn preview must use SWITCH_IN_PLAYER");
assert.ok(spawn.includes("0xDFA80CB25D0A19B3"), "spawn preview must wait for native descent readiness");
assert.ok(
    /function stopPlayerSwitchHard\(\)\s*\{\s*destroySpawnPreviewCamera\(\);/.test(spawn),
    "leaving the preview must destroy the camera"
);
assert.ok(
    /if \(!this\.firstMove\)[\s\S]*?0x95C0A5BBDC189AA1[\s\S]*?0xAAB3200ED59016BC/.test(spawn),
    "distant picks must restart the original native sky transition"
);
assert.ok(spawn.includes("0x95C0A5BBDC189AA1"), "must call STOP_PLAYER_SWITCH");
assert.ok(spawn.includes("0xD9D2CFFF49FAB35F"), "must wait for IS_PLAYER_SWITCH_IN_PROGRESS to clear");
const moveHandler = /__client_spawnMenu_moveCameraTo'[\s\S]*?\n        \}\);/.exec(spawn)[0];
assert.ok(
    !/spawnMenuSkyCameraActive = true/.test(moveHandler),
    "previewing must not claim the sky camera is still active (that forced a bogus SWITCH_IN)"
);
assert.ok(
    spawn.includes("const mustSwitchIn = spawnMenuSkyCameraActive === true"),
    "SWITCH_IN only on the never-previewed path"
);

// 4. group assignment: CEF updates the row optimistically — refresh only on reject (undo)
assert.ok(orgManager.includes("public static bool SetFracRank("), "SetFracRank must report success");
assert.ok(orgManager.includes("public static bool SetFracRankOffline("), "offline path must report success");
assert.ok(rankRepo.includes("public static bool UpdatePlayerRank("), "UpdatePlayerRank must report success");
assert.ok(
    /if \(!Table\.Rank\.Repository\.UpdatePlayerRank\(player, uuid, rank\)\)\s*\{\s*\r?\n\s*Trigger\.ClientEvent\(player, "client\.familyMainMenu\.refresh"\);/.test(famEvents),
    "rejected save must refresh so the optimistic CEF row snaps back"
);
const editMemberFn = /public void EditMemberGroups\([\s\S]*?\n        \}/.exec(famEvents)[0];
assert.ok(
    !editMemberFn.includes("Notify.Send")
    && (editMemberFn.match(/client\.familyMainMenu\.refresh/g) || []).length === 1,
    "successful save must use the manager's single notification and only rejected saves may refresh"
);
assert.ok(
    !adminConsole.includes('mp.events.add("__call_remote_event"'),
    "AdminConsole must not duplicate the shared CEF remote-event forwarder"
);
assert.ok(
    !familyMainClient.includes("mp.events.add('client_menu_familyMain'"),
    "family menu payloads must not be handled twice through mp.events and gm.events"
);
assert.ok(orgManager.includes("StripOptInWarAccess"), "crime load must strip war from DefaultAccess");

// Organization member rank is server-authoritative and refreshes do not reset the current view.
const changeRankFn = /changeRank: async function\(member, mode\) \{[\s\S]*?\r?\n        \},\r?\n        changeWarehouseCloseStatus/.exec(orgMenuUi)[0];
assert.ok(
    !/member\.rank(?:N)?\s*=/.test(changeRankFn),
    "rank buttons must wait for client.org.main.updateMember instead of mutating the row"
);
assert.ok(
    /gm\.events\.add\(prefix \+ 'updateMember', onUpdateMember\)/.test(fractionMenuClient)
    && /pushFactionMenuToCef\(\)/.test(fractionMenuClient),
    "the authoritative member update must be pushed back to CEF"
);
assert.ok(
    orgMenuUi.includes("loaded: false")
    && orgMenuUi.includes("const keepView = this.loaded;")
    && orgMenuUi.includes("this.loaded = true;"),
    "organization menu must distinguish its initial load from member refreshes"
);
assert.ok(
    orgMenuUi.includes("if (!keepView) this.membersSearch = \"\";")
    && /if \(!keepView\) \{\s*this\.tab = 0;\s*\}/.test(orgMenuUi),
    "member refreshes must preserve the active tab and search"
);
assert.ok(
    embeddedMenus.includes('ref="membersScroll"')
    && orgMenuUi.includes("this.$refs.membersScroll.scrollTop = membersScrollTop;"),
    "member refreshes must restore the list scroll position"
);
const permissionCheckmark = ':class="{ on: rankEdit.permissions.indexOf(p.code) != -1 }"';
assert.strictEqual(
    (embeddedMenus.match(new RegExp(permissionCheckmark.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g")) || []).length,
    2,
    "faction and organization permission editors must render active checkmarks"
);
const tradeCheckBackground = inventoryUi
    .split(/\r?\n/)
    .find((line) => line.includes('data:image/svg+xml;utf8'))
    .trim();
assert.ok(
    [familyMenuStyle, fractionMenuStyle, organizationMenuStyle]
        .every((style) => style.split(/\r?\n/).some((line) => line.trim() === tradeCheckBackground)),
    "organization and faction menus must reuse the item-trade checkmark"
);
assert.strictEqual(embeddedMenus, embeddedMenusSource, "built embedded menus must match the CEF source fragment");

assert.ok(
    /function rebuildFactionClothesPreview\(\) \{\s*\r?\n\s*const lp = global\.localplayer;/.test(factionClothesBridge),
    "faction locker preview must define the player before applying clothes"
);
assert.ok(
    !/function bindGovLockerTrigger[\s\S]{0,120}mp\.events\.add/.test(factionGovLockerBridge),
    "government locker selections must not be sent twice"
);

// 5. family war is opt-in, granted per group
const defaultAccess = /OrganizationDefaultAccess = new RankToAccess\[\]\s*\{[\s\S]*?\};/.exec(orgManager)[0];
assert.ok(!/RankToAccess\.IsWar\b/.test(defaultAccess), "war participation must not be a default access");
assert.ok(!/RankToAccess\.FamilyZoneAttack\b/.test(defaultAccess), "war scheduling must not be a default access");
assert.ok(
    !/AddDefaultAccessIfMissing\(organizationData\.DefaultAccess, RankToAccess\.IsWar\)/.test(orgManager),
    "crime enable paths must not re-inject IsWar into DefaultAccess"
);
assert.ok(
    !/AddDefaultAccessIfMissing\(organizationData\.DefaultAccess, RankToAccess\.FamilyZoneAttack\)/.test(orgManager),
    "crime enable paths must not re-inject FamilyZoneAttack into DefaultAccess"
);
assert.ok(famMenuUi.includes('"WAR"'), "roles editor must expose war participation");
assert.ok(famMenuUi.includes('"WAR_START"'), "roles editor must expose war scheduling");

// chat/G: keep-open class/flag before the hide race, then recover with sync(true)
const chatInit = read("client_packages/interface/lifehud/lifeHudChatInit.js");
const gmenu = read("src_client/lifehud/gmenu.js");
assert.ok(
    /setChatInputOverlay\(true\);[\s\S]*?original\(open, mode\);[\s\S]*?notifyChatInputState/.test(chatInit),
    "chat-input-open must be set before notify -> menuOpen -> App.svelte sync(false)"
);
assert.ok(
    chatInit.includes('syncLifeHudVisibility(true)'),
    "chat overlay must recover HUD if a hide already ran"
);
assert.ok(chatInit.includes('lifehud-chat-open'), "chat must mark body for the CSS keep-open rule");
assert.ok(
    hudChrome.includes(':not(.lifehud-chat-open)'),
    "legacy menu CSS must not hide LifeHUD while chat is open"
);
assert.ok(
    hudVis.includes("event.target?.id === 'chat_input'") && hudVis.includes("syncLifeHudVisibility(true)"),
    "typing in chat must centrally restore HUD on every input event"
);
assert.ok(
    gmenu.includes('syncLifeHudVisibility(true)'),
    "G menu flag emmit must recover HUD after menuOpen hide race"
);

// root cause of "typing hides the HUD": mp.keys.bind fires even with CEF focus, so every
// typed letter ran its game bind (hide HUD, inventory, menus). ESC must stay live.
const bind = read("src_client/player/bind.js");
const inputBlocked = /const isBinderInputBlocked = \(keyCode\) => \{[\s\S]*?\n\};/.exec(bind)[0];
assert.ok(
    /global\.chatActive && vk !== global\.Keys\.VK_ESCAPE/.test(inputBlocked),
    "binder must ignore keys while the chat input owns the keyboard"
);
assert.ok(
    inputBlocked.indexOf("const vk =") < inputBlocked.indexOf("global.chatActive"),
    "vk must be parsed before the chat guard uses it"
);
assert.ok(
    /VK_R, true, \(\) => \{\s*\r?\n\s*if \(global\.chatActive\) return;/.test(read("src_client/player/weapon.js")),
    "the direct R reload bind bypasses the binder, so it needs its own chat guard"
);

// spawn fallback must not invent a "last position" — freeCamera teleports to those coords
assert.ok(
    !spawn.includes("DEFAULT_LAST_SPAWN"),
    "client fallback must not fabricate the last spawn point"
);
const fallbackList = /function buildClientSpawnList\([\s\S]*?\n\}/.exec(spawn)[0];
assert.ok(
    !/'last'/.test(fallbackList),
    "only the server knows the last position; a placeholder would spawn the player there"
);

// AdminConsole loads after main.js and shadows playermenu's client_setGlobalValue
assert.ok(
    /key === "isChatOpen"[\s\S]{0,400}global\.chatActive = !!val/.test(adminConsole),
    "effective client_setGlobalValue handler must set chatActive from CEF RPC"
);

// 6. tablet permission ids must match the C# enum (69 is FamilyZoneAttack, not Search)
assert.ok(/"FamilyZoneAttack": 69/.test(names), "FamilyZoneAttack must map to 69");
assert.ok(/69: 'FamilyZoneAttack'/.test(names), "reverse map must agree");
assert.ok(/"Search": 65/.test(names), "Search is 65 in RankToAccess");
assert.ok(/"FamilyZoneAttack": "Забитие войны"/.test(names), "war scheduling needs its Russian label");
assert.ok(/"IsWar": "Участие в войне семей"/.test(names), "war participation needs its Russian label");

console.log("OK hud keep-alive, spawn camera, org group save, opt-in family war");
