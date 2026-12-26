const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const expect = (c, m) => { if (!c) throw new Error(m); };

const cmds = read('dotnet/resources/NeptuneEvo/Core/Commands.cs');
expect(/CMD_hardbanTarget\(ExtPlayer player, int id, string reason\)/.test(cmds), 'hardban [ID] reason');
expect(/CMD_unhardTarget\(ExtPlayer player, string login, string reason\)/.test(cmds), 'unhard [login] reason');
expect(/CMD_offlineHardbanTarget\(ExtPlayer player, int staticId, string reason\)/.test(cmds), 'offhardban [staticId] reason');

const admin = read('dotnet/resources/NeptuneEvo/Core/Admin.cs');
expect(/hardbanPlayer\(ExtPlayer player, ExtPlayer target, string reason\)/.test(admin), 'hardban no time');
expect(/PardonHardLogin\(login\)/.test(admin), 'unhard by login');

expect(/PardonHardLogin\(string login\)/.test(read('dotnet/resources/NeptuneEvo/Core/Ban.cs')), 'PardonHardLogin');

const spec = read('dotnet/resources/NeptuneEvo/Core/Commands_AdminSpec.cs');
expect(/ProjectBlacklist\.BanSocial\(\s*socialClub, serverIds, reason/.test(spec), 'bansocial reason');
expect(/requireReason: true/.test(spec), 'reason required');

const auth = read('dotnet/resources/NeptuneEvo/Accounts/Autorization/Repository.cs');
expect(/Ishard > 0/.test(auth) && /AutorizationEnum\.Banned/.test(auth), 'auth hardban block');

console.log('OK: hardban/bansocial wiring');