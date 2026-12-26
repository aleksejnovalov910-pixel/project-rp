// ponytail: dump CEF + F_* keys + client bridge stay wired
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'client_packages/cef/AdminCommandsMenu/index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'client_packages/cef/AdminCommandsMenu/listMenu.css'), 'utf8');
const menu = fs.readFileSync(path.join(root, 'client_packages/cef/AdminCommandsMenu/menu.js'), 'utf8');
const client = fs.readFileSync(path.join(root, 'src_client/admin/adminCommandsMenu.js'), 'utf8');
const keys = fs.readFileSync(path.join(root, 'dotnet/resources/NeptuneEvo/Fractions/AdminFractionKeys.cs'), 'utf8');
const cmds = fs.readFileSync(path.join(root, 'dotnet/resources/NeptuneEvo/Core/Commands.cs'), 'utf8');
const access = fs.readFileSync(path.join(root, 'dotnet/resources/NeptuneEvo/Functions/CommandsAccess.cs'), 'utf8');

assert(html.includes('id="jobsModal"') && html.includes('PLAYERS ONLINE'), 'iface1 jobs');
assert(html.includes('id="actionMenu"') && html.includes('actionColLeft'), 'iface2 actions');
assert(html.includes('id="listModal"') && html.includes('FACTION KEYS'), 'iface3 list');
assert(css.includes('acm-jobs') && css.includes('border-radius:0'), 'dark sharp style');
assert(menu.includes('showJobs') && menu.includes('setActions') && menu.includes('setItems'), 'menu API');
assert(client.includes('openPlayersFindJobsModal') && client.includes('openAdminPlayerContextMenu'), 'client bridge');
assert(keys.includes('F_LSPD') && keys.includes('TryResolve'), 'fraction keys');
assert(cmds.includes('AdminFractionKeys.TryResolve') && cmds.includes('GreedyArg = true'), 'faction cmds use keys');
assert(/AdminCommands\.Unmute,\s*1/.test(access), 'unmute L1');
assert(/AdminCommands\.FactionGiveItem,\s*6/.test(access), 'faction_give_item L6');

// reject numeric IDs (mirrors TryResolve)
function tryResolve(key, map) {
  if (/^\d+$/.test(String(key).trim())) return false;
  return Object.prototype.hasOwnProperty.call(map, String(key).trim().toUpperCase());
}
const map = { F_LSPD: 7, F_EMS: 8 };
assert(tryResolve('F_LSPD', map) === true, 'key ok');
assert(tryResolve('7', map) === false, 'numeric rejected');

console.log('admin dump menu check ok');

function assert(cond, msg) {
  if (!cond) {
    console.error('FAIL:', msg);
    process.exit(1);
  }
}
