const fs = require('fs');
const path = require('path');
const p = path.join(__dirname, '..', 'client_packages', 'FamilyMainMenu', 'playerFamily_mainMenu.js');
let c = fs.readFileSync(p, 'utf8');
const old = 'async createNewGroup(a){try{const b=await serverAPI.getAsync("server_playerFamily_createNewGroup",a);this.groups.push({id:b,name:a,permissions:[]})}catch(a){serverAPI.notifyError(a)}}';
const neu = 'async createNewGroup(a){try{await serverAPI.getAsync("server_playerFamily_createNewGroup",a)}catch(a){serverAPI.notifyError(a)}}';
if (!c.includes(old)) { console.error('createNewGroup pattern not found'); process.exit(1); }
fs.writeFileSync(p, c.replace(old, neu));
console.log('patched createNewGroup');