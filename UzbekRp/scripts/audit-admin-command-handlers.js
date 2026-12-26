/**
 * Audit TZ admin commands vs chat [Command], console cases, stub markers.
 * Run: node scripts/audit-admin-command-handlers.js
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const { EXPECTED } = (() => {
  // reuse list from verify script without executing its exit
  const verify = fs.readFileSync(path.join(__dirname, 'verify-admin-commands-access.js'), 'utf8');
  const m = verify.match(/const EXPECTED = (\{[\s\S]*?\n\});/);
  if (!m) throw new Error('EXPECTED not found');
  // eslint-disable-next-line no-eval
  return { EXPECTED: eval('(' + m[1] + ')') };
})();

const DOTNET = path.join(ROOT, 'dotnet/resources/NeptuneEvo');
const CONSOLE = path.join(DOTNET, 'AleSystems/AdminConsoleRpc.cs');
const ACCESS = path.join(DOTNET, 'Functions/CommandsAccess.cs');

function walkCs(dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      if (ent.name === 'bin' || ent.name === 'obj') continue;
      walkCs(p, out);
    } else if (ent.name.endsWith('.cs')) out.push(p);
  }
  return out;
}

const csFiles = walkCs(DOTNET);
const allCs = csFiles.map((f) => fs.readFileSync(f, 'utf8')).join('\n');
const consoleSrc = fs.readFileSync(CONSOLE, 'utf8');
const accessSrc = fs.readFileSync(ACCESS, 'utf8');

// AdminCommands.X = "name"
const constMap = {};
for (const m of accessSrc.matchAll(/public const string (\w+) = "([^"]+)";/g)) {
  constMap[m[1]] = m[2];
  constMap[m[2]] = m[2];
}

function stripLineComments(src) {
  return src.replace(/^\s*\/\/.*$/gm, '');
}

const allCsNoComments = stripLineComments(allCs);

function hasChatCommand(cmd) {
  // [Command("cmd")] or [Command(AdminCommands.Foo)] where Foo maps to cmd
  if (new RegExp(`\\[Command\\(\\s*"${cmd}"`, 'i').test(allCsNoComments)) return true;
  if (new RegExp(`\\[Command\\(\\s*'${cmd}'`, 'i').test(allCsNoComments)) return true;
  for (const [sym, name] of Object.entries(constMap)) {
    if (name !== cmd) continue;
    if (!/^[A-Za-z_]/.test(sym)) continue;
    if (new RegExp(`\\[Command\\(\\s*AdminCommands\\.${sym}\\b`).test(allCsNoComments)) return true;
  }
  return false;
}

function hasCommentedChat(cmd) {
  if (new RegExp(`//\\s*\\[Command\\(\\s*"${cmd}"`, 'i').test(allCs)) return true;
  for (const [sym, name] of Object.entries(constMap)) {
    if (name !== cmd) continue;
    if (!/^[A-Za-z_]/.test(sym)) continue;
    if (new RegExp(`//\\s*\\[Command\\(\\s*AdminCommands\\.${sym}\\b`).test(allCs)) return true;
  }
  return false;
}

function hasConsoleCase(cmd) {
  // Explicit switch case OR reflection bridge (TryInvokeChatCommand in default)
  if (new RegExp(`case\\s+"${cmd}"\\s*:`).test(consoleSrc)) return true;
  return /TryInvokeChatCommand/.test(consoleSrc);
}

function consoleIsStub(cmd) {
  if (!hasConsoleCase(cmd)) return false;
  const idx = consoleSrc.search(new RegExp(`case\\s+"${cmd}"\\s*:`));
  if (idx < 0) return false;
  const slice = consoleSrc.slice(idx, idx + 900);
  const body = slice.replace(/^case\s+"[^"]+"\s*:\s*/i, '').split(/\n\s*case\s+"/)[0];
  // strip typical arg-guard early returns
  const work = body.replace(/if\s*\([^;{]+\)\s*return Error\("[^"]*"\);\s*/g, '');
  if (/в разработке|not supported|недоступн|неактуальн|пока не реализован|не подключена/i.test(work))
    return true;
  // body is only `return Error("...");` (+ break/whitespace)
  const stripped = work.replace(/\bbreak\s*;/g, '').replace(/\/\/[^\n]*/g, '').trim();
  if (/^return Error\("[^"]*"\);\s*$/.test(stripped)) return true;
  return false;
}

function handlerLooksStub(cmd) {
  // CMD_xxx with "в разработке" nearby
  const re = new RegExp(`(CMD_${cmd.replace(/-/g, '_')}[\\s\\S]{0,400}|Command\\([^)]*${cmd}[^)]*\\)[\\s\\S]{0,500})`, 'i');
  const m = allCs.match(re);
  if (!m) return false;
  return /в разработке|TODO|not implemented/i.test(m[0]);
}

const all = [];
for (const [lvl, cmds] of Object.entries(EXPECTED)) {
  for (const cmd of cmds) all.push({ cmd, lvl: Number(lvl) });
}

const A = []; // no chat command (or only commented)
const B = []; // stub / console stub
const ok = [];

for (const { cmd, lvl } of all) {
  const chat = hasChatCommand(cmd);
  const commented = hasCommentedChat(cmd);
  const cons = hasConsoleCase(cmd);
  const stubCons = consoleIsStub(cmd);
  const stubHandler = handlerLooksStub(cmd);

  if (!chat) {
    A.push({ cmd, lvl, commented, cons });
  }
  if (stubCons || stubHandler) {
    B.push({ cmd, lvl, stubCons, stubHandler, chat, cons });
  }
  if (chat && !stubCons && !stubHandler) ok.push(cmd);
}

console.log(`TZ total: ${all.length}`);
console.log(`OK (chat + not stub): ${ok.length}`);
console.log(`\n=== A: missing [Command] (${A.length}) ===`);
for (const x of A.sort((a, b) => a.lvl - b.lvl || a.cmd.localeCompare(b.cmd))) {
  console.log(`L${x.lvl} ${x.cmd}${x.commented ? ' (commented)' : ''}${x.cons ? ' [console]' : ''}`);
}
console.log(`\n=== B: stub markers (${B.length}) ===`);
for (const x of B.sort((a, b) => a.lvl - b.lvl || a.cmd.localeCompare(b.cmd))) {
  console.log(`L${x.lvl} ${x.cmd} consStub=${!!x.stubCons} handlerStub=${!!x.stubHandler}`);
}

// write machine-readable
const out = { A, B, okCount: ok.length, total: all.length };
fs.writeFileSync(path.join(__dirname, 'audit-admin-command-handlers.json'), JSON.stringify(out, null, 2));
console.log('\nWrote scripts/audit-admin-command-handlers.json');
