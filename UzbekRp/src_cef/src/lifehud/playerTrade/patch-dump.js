const fs = require('fs');
const path = require('path');

const target = path.join(__dirname, 'playerInventoryTrade.js');
let s = fs.readFileSync(target, 'utf8');

s = s.replace(/playerInventoryMenu\.vue/g, 'playerTradeMenu.vue');
s = s.replace(
    'const playerInventoryMenu=new MenuManager("playerInventory"',
    'const playerTradeMenu=new MenuManager("playerTrade"'
);
s = s.replace('invApp=playerInventoryMenu.vue', 'invApp=playerTradeMenu.vue');
s = s.replace(
    /getIcoPath\(\)\{var t=this\.data\.ico\|\|"E";if\("E"===t\)return"";var e="UI\/Inventory\/Items\/";return typeof document!=="undefined"&&document\.body&&\("playerTrade"===document\.body\.getAttribute\("data-preview-menu"\)\|\|"playerInventory"===document\.body\.getAttribute\("data-preview-menu"\)\)&&\(e="\.\.\/dependencies\/Menu\/UI\/Inventory\/Items\/"\),e\+t\}/,
    'getIcoPath(){var t=this.data.ico||"E";if("E"===t)return"";if(typeof invIcoPath==="function")return invIcoPath(this.data);return"package://interface/lifehud/Inventory/items/"+t}'
);

const cut = s.indexOf('\n// --- AUTO GENERATED MOCK DATA');
if (cut > 0) {
    s = s.slice(0, cut);
}

s = s.replace(/rpc\.on\("client_browsers_tradeSystem_traderStatus"[\s\S]*$/, '');

s = s.replace(
    'if("tradeItem"==_src.type&&"item"==t.type&&-1!=_src.sourceslot&&0<_src.data.count)',
    'if("tradeItem"==_src.type&&"item"==t.type&&0<_src.data.count)'
);

fs.writeFileSync(target, s + '\nwindow.playerTradeMenu=playerTradeMenu;\n');
console.log('patched ok', s.length);
