const assert = require('assert');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const metadata = JSON.parse(read('src_client/lifehud/inventoryItemsMeta.json'));
const menu = read('client_packages/cef/PlayerMenu/PlayerMenuMain/playermenu.html');
const playerMenu = read('src_client/player/playermenu.js');
const inventory = read('src_client/lifehud/inventoryBridge.js');
const spawn = read('src_client/player/spawnMenu.js');
const npcDialogs = read('src_client/player/npc_dialogs.js');

assert.strictEqual(metadata['780'].icon, 'inv-item-ChangeToken');
assert.strictEqual(metadata['781'].icon, 'inv-item-ChangeToken');
assert.ok(read('src_client/lifehud/inventoryConvert.js').includes("'inv-item-ChangeToken': 'paper.png'"));
assert.ok(inventory.includes('if (optimisticOk) pushInventoryUiImmediate();'));
assert.ok(!spawn.includes('const cameraTarget = parsed.find'));
assert.ok(playerMenu.includes('questList: buildPlayerMenuQuestList()'));
assert.ok(menu.includes('class="playerMenu-reticle-preview"'));
assert.ok(menu.includes('reticle-rangeslider type="range" v-model.number="p.value" @input="settingReticleUpdate(p, pIndex)"'));
assert.ok(menu.includes("app.settingReticleUpdate(params[index], index);"));
assert.strictEqual((menu.match(/<input chat-rangeslider/g) || []).length, 4);
assert.strictEqual((menu.match(/chat-setting="chat/g) || []).length, 4);
assert.ok(menu.includes("var key = this.$element.attr('chat-setting');"));
assert.ok(menu.includes('var gap = Math.max(0, gapValue * 2);'));
assert.strictEqual((menu.match(/>Хитмаркер<\/div>/g) || []).length, 1);
assert.ok(menu.includes("mp.trigger('client.playermenu.hitmarker.toggle'"));
assert.ok(playerMenu.includes("mp.events.add('client.playermenu.hitmarker.toggle'"));
assert.ok(npcDialogs.includes('window.lifeHudNewbieQuestResync && window.lifeHudNewbieQuestResync()'));
assert.ok(menu.includes('overflow-x: hidden;'));
assert.ok(menu.includes('currentSettingTab === 0" key="interface-settings"'));
assert.ok(menu.includes('currentSettingTab === 5" key="chat-settings"'));
assert.strictEqual((menu.match(/<chrome-picker style="width: 340px;" v-model="currentSetting.speedometer/g) || []).length, 2);
assert.ok(menu.includes('class="playerMenu-binder-section"'));
assert.ok(!menu.includes('>БЕЗОПАСНОСТЬ</button>'));

console.log('F10 and inventory smoke checks passed');
